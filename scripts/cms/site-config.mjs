import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = process.cwd();
const CONFIG_PATH = path.join(ROOT_DIR, 'src', 'config', 'config.json');
const SOCIAL_PATH = path.join(ROOT_DIR, 'src', 'config', 'social.json');
const MENU_PATH = path.join(ROOT_DIR, 'src', 'config', 'menu.json');

export function getSiteConfig() {
  const config = fs.existsSync(CONFIG_PATH) ? JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8')) : {};
  const social = fs.existsSync(SOCIAL_PATH) ? JSON.parse(fs.readFileSync(SOCIAL_PATH, 'utf8')) : {};
  const menu = fs.existsSync(MENU_PATH) ? JSON.parse(fs.readFileSync(MENU_PATH, 'utf8')) : {};
  return { config, social, menu };
}

export function saveSiteConfig(newConfig) {
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(newConfig, null, 2) + '\n', 'utf8');
  return { success: true, config: newConfig };
}

export function saveSocialConfig(newSocial) {
  fs.writeFileSync(SOCIAL_PATH, JSON.stringify(newSocial, null, 2) + '\n', 'utf8');
  return { success: true, social: newSocial };
}

export function saveMenuConfig(newMenu) {
  fs.writeFileSync(MENU_PATH, JSON.stringify(newMenu, null, 2) + '\n', 'utf8');
  return { success: true, menu: newMenu };
}
