import fs from "node:fs/promises";
import path from "node:path";
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import {
  put as vercelBlobPut,
  get as vercelBlobGet,
  del as vercelBlobDel,
} from "@vercel/blob";

export type StorageVisibility = "private" | "public";

function isVercelBlobConfigured(): boolean {
  return Boolean(
    process.env.BLOB_READ_WRITE_TOKEN ||
      (process.env.VERCEL_OIDC_TOKEN && process.env.BLOB_STORE_ID)
  );
}

function getStorageProvider(): "s3" | "vercel-blob" | "local" {
  if (
    process.env.STORAGE_PROVIDER === "s3" &&
    process.env.S3_ACCESS_KEY_ID &&
    process.env.S3_SECRET_ACCESS_KEY &&
    process.env.S3_BUCKET_PRIVATE
  ) {
    return "s3";
  }
  if (isVercelBlobConfigured()) {
    return "vercel-blob";
  }
  return "local";
}

function getLocalBaseDir(visibility: StorageVisibility): string {
  if (process.env.VERCEL === "1") {
    return path.resolve(
      /*turbopackIgnore: true*/ "/tmp/yash-storage",
      visibility
    );
  }
  const rel =
    visibility === "private"
      ? process.env.LOCAL_PRIVATE_STORAGE_DIR || "./storage/private"
      : process.env.LOCAL_PUBLIC_STORAGE_DIR || "./storage/public";
  return path.resolve(/*turbopackIgnore: true*/ process.cwd(), rel);
}

export function sanitizeStorageKey(rawKey: string): string {
  const normalized = rawKey.replaceAll("\\", "/").replace(/^\/+/, "");
  const segments = normalized.split("/").filter(Boolean);
  if (
    segments.length === 0 ||
    segments.some((seg) => seg === "." || seg === ".." || seg.includes("\0"))
  ) {
    throw new Error(`Invalid storage key: ${rawKey}`);
  }
  return segments.join("/");
}

let cachedS3Client: S3Client | null = null;

function getS3Client(): S3Client {
  if (!cachedS3Client) {
    cachedS3Client = new S3Client({
      region: process.env.S3_REGION || "ap-south-1",
      endpoint: process.env.S3_ENDPOINT || undefined,
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY_ID || "",
        secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || "",
      },
      forcePathStyle: Boolean(process.env.S3_ENDPOINT),
    });
  }
  return cachedS3Client;
}

export async function putObjectBytes(opts: {
  visibility: StorageVisibility;
  key: string;
  body: Uint8Array | Buffer;
  contentType: string;
}): Promise<{ key: string; publicUrl?: string }> {
  const key = sanitizeStorageKey(opts.key);
  const provider = getStorageProvider();

  if (provider === "s3") {
    const bucket =
      opts.visibility === "private"
        ? process.env.S3_BUCKET_PRIVATE!
        : process.env.S3_BUCKET_PUBLIC || process.env.S3_BUCKET_PRIVATE!;
    await getS3Client().send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: Buffer.from(opts.body),
        ContentType: opts.contentType,
      })
    );
    const publicUrl =
      opts.visibility === "public" && process.env.S3_PUBLIC_BASE_URL
        ? `${process.env.S3_PUBLIC_BASE_URL.replace(/\/$/, "")}/${key}`
        : undefined;
    return { key, publicUrl };
  }

  if (provider === "vercel-blob") {
    const blobPath = `${opts.visibility}/${key}`;
    await vercelBlobPut(blobPath, Buffer.from(opts.body), {
      access: "private",
      contentType: opts.contentType,
      addRandomSuffix: false,
      allowOverwrite: true,
    });
    return {
      key,
      publicUrl: opts.visibility === "public" ? `/api/media/${key}` : undefined,
    };
  }

  const baseDir = getLocalBaseDir(opts.visibility);
  const targetPath = path.resolve(/*turbopackIgnore: true*/ baseDir, key);
  if (!targetPath.startsWith(baseDir + path.sep)) {
    throw new Error("Path traversal detected");
  }
  await fs.mkdir(path.dirname(targetPath), { recursive: true });
  await fs.writeFile(targetPath, opts.body);

  return {
    key,
    publicUrl: opts.visibility === "public" ? `/api/media/${key}` : undefined,
  };
}

export async function getObjectBytes(opts: {
  visibility: StorageVisibility;
  key: string;
}): Promise<Buffer | null> {
  const key = sanitizeStorageKey(opts.key);
  const provider = getStorageProvider();

  if (provider === "s3") {
    const bucket =
      opts.visibility === "private"
        ? process.env.S3_BUCKET_PRIVATE!
        : process.env.S3_BUCKET_PUBLIC || process.env.S3_BUCKET_PRIVATE!;
    try {
      const response = await getS3Client().send(
        new GetObjectCommand({ Bucket: bucket, Key: key })
      );
      if (!response.Body) return null;
      const byteArr = await response.Body.transformToByteArray();
      return Buffer.from(byteArr);
    } catch {
      return null;
    }
  }

  if (provider === "vercel-blob") {
    const blobPath = `${opts.visibility}/${key}`;
    try {
      const res = await vercelBlobGet(blobPath, { access: "private" });
      if (!res || res.statusCode !== 200 || !res.stream) return null;
      const arrayBuf = await new Response(res.stream).arrayBuffer();
      return Buffer.from(arrayBuf);
    } catch {
      return null;
    }
  }

  const baseDir = getLocalBaseDir(opts.visibility);
  const targetPath = path.resolve(/*turbopackIgnore: true*/ baseDir, key);
  if (!targetPath.startsWith(baseDir + path.sep)) {
    return null;
  }
  try {
    return await fs.readFile(targetPath);
  } catch {
    return null;
  }
}

export async function deleteObject(opts: {
  visibility: StorageVisibility;
  key: string;
}): Promise<void> {
  const key = sanitizeStorageKey(opts.key);
  const provider = getStorageProvider();

  if (provider === "s3") {
    const bucket =
      opts.visibility === "private"
        ? process.env.S3_BUCKET_PRIVATE!
        : process.env.S3_BUCKET_PUBLIC || process.env.S3_BUCKET_PRIVATE!;
    await getS3Client().send(
      new DeleteObjectCommand({ Bucket: bucket, Key: key })
    );
    return;
  }

  if (provider === "vercel-blob") {
    await vercelBlobDel(`${opts.visibility}/${key}`);
    return;
  }

  const baseDir = getLocalBaseDir(opts.visibility);
  const targetPath = path.resolve(/*turbopackIgnore: true*/ baseDir, key);
  if (!targetPath.startsWith(baseDir + path.sep)) {
    return;
  }
  await fs.rm(targetPath, { force: true });
}

export function getStorageModeInfo() {
  const provider = getStorageProvider();
  return {
    provider,
    isCloudPrivateStorage: provider === "s3" || provider === "vercel-blob",
    privatePathLabel:
      provider === "s3"
        ? `s3://${process.env.S3_BUCKET_PRIVATE}`
        : provider === "vercel-blob"
          ? "Vercel Private Blob Store"
          : getLocalBaseDir("private"),
  };
}
