import "server-only";
import { AwsClient } from "aws4fetch";
import { mkdir, readFile, writeFile, rm } from "node:fs/promises";
import path from "node:path";

// Development only: with no R2 settings, recordings go to .local-recordings (git-ignored).
const local = () => process.env.NODE_ENV !== "production" && !process.env.R2_BUCKET;
const localPath = (key: string) => path.join(process.cwd(), ".local-recordings", ...key.split("/").filter((p) => p && p !== ".."));

async function request(key: string, init?: RequestInit) {
  const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET } = process.env;
  if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET) throw new Error("R2 is not configured");
  const r2 = new AwsClient({ accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY, service: "s3", region: "auto", retries: 2 });
  const res = await r2.fetch(`https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${R2_BUCKET}/${key}`, init);
  if (!res.ok) throw new Error(`R2 request failed: ${res.status}`);
  return res;
}

export const putRecording = async (key: string, body: ArrayBuffer, contentType: string) => {
  if (local()) {
    await mkdir(path.dirname(localPath(key)), { recursive: true });
    return void (await writeFile(localPath(key), Buffer.from(body)));
  }
  await request(key, { method: "PUT", body, headers: { "content-type": contentType } });
};

export const getRecording = async (key: string) =>
  local() ? new Uint8Array(await readFile(localPath(key))).buffer : (await request(key)).arrayBuffer();

export const deleteRecording = async (key: string) => {
  if (local()) {
    try { await rm(localPath(key), { recursive: true, force: true }); } catch {}
    return;
  }
  await request(key, { method: "DELETE" });
};
