import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

import { PutObjectCommand } from "@aws-sdk/client-s3";

import { env } from "../config/env.js";
import { s3Client } from "../config/aws.js";

const uploadDirectory = fileURLToPath(
  new URL("../../uploads/resumes/", import.meta.url)
);

const cleanFileName = (name) => {
  return path.basename(name)
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .slice(-100) || "resume.pdf";
};

export const storeResumeFile = async ({
  userId,
  buffer,
  originalName
}) => {
  const uniqueName = `${randomUUID()}-${cleanFileName(originalName)}`;

  const bucket = env.AWS_S3_BUCKET;

  const useS3 =
    Boolean(bucket) &&
    !["your-careerpilot-bucket", "your-bucket-name"].includes(bucket);

  if (useS3) {
    const key = `resumes/${userId}/${uniqueName}`;

    await s3Client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: buffer,
        ContentType: "application/pdf",
        ServerSideEncryption: "AES256"
      })
    );

    return {
      storageProvider: "s3",
      storageKey: key
    };
  }

  // Local development storage
  const userDirectory = path.join(
    uploadDirectory,
    String(userId)
  );

  await mkdir(userDirectory, { recursive: true });

  const absolutePath = path.join(userDirectory, uniqueName);

  await writeFile(absolutePath, buffer, { flag: "wx" });

  return {
    storageProvider: "local",
    storageKey: `${userId}/${uniqueName}`
  };
};