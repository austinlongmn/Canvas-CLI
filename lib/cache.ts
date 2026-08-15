import path from "path";
import os from "os";
import { APP_IDENTIFIER } from "./config.js";
import { CanvasCourse } from "../types/index.js";
import { mkdir, readFile, writeFile } from "node:fs/promises";

export interface CacheData {
  courses?: CanvasCourse[];
}

let globalCache: CacheData | null = null;

// Cache file path in user's home directory
function getCachePath() {
  const xdgCacheHome =
    process.env.XDG_CACHE_HOME || path.join(os.homedir(), ".cache");
  let cacheDir = path.join(xdgCacheHome, APP_IDENTIFIER);

  if (os.platform() == "win32" && process.env.LOCALAPPDATA) {
    cacheDir = path.join(process.env.LOCALAPPDATA, APP_IDENTIFIER);
  }

  return path.join(cacheDir, "cache.json");
}

async function readCache(): Promise<CacheData> {
  const cachePath = getCachePath();
  let cacheData: object = {};
  try {
    const file = await readFile(cachePath, "utf8");
    const readData: unknown = JSON.parse(file);

    if (
      typeof readData === "object" &&
      readData !== null &&
      !Array.isArray(readData)
    ) {
      cacheData = readData;
    }
  } catch (err: any) {
    if (!("code" in err && err.code === "ENOENT")) {
      throw err;
    }
  }

  return {
    ...cacheData,
  };
}

export async function getCache(): Promise<CacheData> {
  if (globalCache == null) {
    globalCache = await readCache();
  }

  return globalCache;
}

export async function persistCache() {
  const cachePath = getCachePath();
  await mkdir(path.dirname(cachePath), { recursive: true });
  await writeFile(cachePath, JSON.stringify(globalCache));
}
