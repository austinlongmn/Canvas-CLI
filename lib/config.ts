/**
 * Configuration management for Canvas CLI
 */

import fs from "fs";
import path from "path";
import os from "os";
import type { CanvasConfig, InstanceConfig } from "../types/index.js";

export const APP_IDENTIFIER = "caphefalumi.canvas-cli";
const FALLBACK_PATH = path.join(os.homedir(), ".canvaslms-cli-config.json");

// Configuration file path in user's home directory
//
// Falls back to previous ~/.canvaslms-cli-config.json if the new location
// doesn't exist.
export function getConfigPath() {
  const xdgConfigHome =
    process.env.XDG_CONFIG_HOME || path.join(os.homedir(), ".config");
  let configDir = path.join(xdgConfigHome, APP_IDENTIFIER);

  if (os.platform() == "win32" && process.env.LOCALAPPDATA) {
    configDir = path.join(process.env.LOCALAPPDATA, APP_IDENTIFIER);
  }

  let configFilename = path.join(configDir, "config.json");

  if (!fs.existsSync(configFilename) && fs.existsSync(FALLBACK_PATH)) {
    return FALLBACK_PATH;
  } else {
    return configFilename;
  }
}

// Get default configuration structure
export function getDefaultConfig(): CanvasConfig {
  return {
    domain: "",
    token: "",
    createdAt: new Date().toISOString(),
    lastUpdated: new Date().toISOString(),
  };
}

// Load configuration from file
export function loadConfig(): InstanceConfig {
  try {
    const configFilename = getConfigPath();
    // Load from config file
    if (fs.existsSync(configFilename)) {
      const configData: CanvasConfig = JSON.parse(
        fs.readFileSync(configFilename, "utf8"),
      );
      if (configData.domain && configData.token) {
        // Clean up domain - remove https:// and trailing slashes
        const domain = configData.domain
          .replace(/^https?:\/\//, "")
          .replace(/\/$/, "");
        return { domain, token: configData.token };
      }
    }
    // No configuration found
    console.error("No Canvas configuration found!");
    console.error(
      '\nPlease run "canvas config setup" to configure your Canvas credentials.',
    );
    process.exit(1);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`Error loading configuration: ${errorMessage}`);
    process.exit(1);
  }
}

// Save configuration to file
export function saveConfig(
  domain: string,
  token: string,
  tableTruncate?: boolean,
  enableCache?: boolean,
): boolean {
  try {
    // Read existing config to preserve createdAt
    const existingConfig = readConfig();

    const config: CanvasConfig = {
      domain: domain.replace(/^https?:\/\//, "").replace(/\/$/, ""),
      token,
      tableTruncate:
        tableTruncate !== undefined
          ? tableTruncate
          : (existingConfig?.tableTruncate ?? false),
      enableCache:
        enableCache !== undefined
          ? enableCache
          : (existingConfig?.enableCache ?? false),
      createdAt: existingConfig?.createdAt || new Date().toISOString(),
      lastUpdated: new Date().toISOString(),
    };

    const configPath = getConfigPath();
    fs.mkdirSync(path.dirname(configPath), { recursive: true });
    fs.writeFileSync(getConfigPath(), JSON.stringify(config, null, 2), {
      encoding: "utf8",
      mode: 0o600,
    });
    return true;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`Error saving configuration: ${errorMessage}`);
    return false;
  }
}

// Check if config file exists
export function configExists(): boolean {
  return fs.existsSync(getConfigPath());
}

// Delete config file
export function deleteConfig(): boolean {
  try {
    const configPath = getConfigPath();
    let deletedFile = false;
    if (fs.existsSync(configPath)) {
      fs.unlinkSync(configPath);
      deletedFile = true;
    }
    if (fs.existsSync(FALLBACK_PATH)) {
      fs.unlinkSync(FALLBACK_PATH);
      deletedFile = true;
    }
    return deletedFile;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`Error deleting configuration: ${errorMessage}`);
    return false;
  }
}

// Read current configuration (if exists)
export function readConfig(): CanvasConfig | null {
  try {
    const configFile = getConfigPath();
    if (fs.existsSync(configFile)) {
      const config = JSON.parse(
        fs.readFileSync(configFile, "utf8"),
      ) as CanvasConfig;

      // Backward compatibility: add tableTruncate if missing
      let changedConfig = false;
      if (config.tableTruncate === undefined) {
        config.tableTruncate = false; // Default to wrap mode
        changedConfig = true;
      }

      if (config.enableCache === undefined) {
        config.enableCache = false;
        changedConfig = true;
      }

      if (changedConfig) {
        // Save the updated config
        fs.writeFileSync(configFile, JSON.stringify(config, null, 2), {
          encoding: "utf8",
          mode: 0o600,
        });
      }

      return config;
    }
    return null;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`Error reading configuration: ${errorMessage}`);
    return null;
  }
}

/**
 * Get the Canvas instance configuration
 */
export function getInstanceConfig(): InstanceConfig {
  return loadConfig();
}
