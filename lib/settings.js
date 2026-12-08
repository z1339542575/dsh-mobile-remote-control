// Persistent state for 移动远控. Everything lives under $DSH_HOME/mobile-remote,
// never in the profile's cordis.patch.yml (that file belongs to the user).
import { randomInt } from 'node:crypto';
import { homedir } from 'node:os';
import { join, dirname } from 'node:path';
import { mkdir, readFile, writeFile, rm, chmod } from 'node:fs/promises';

const PIN_RE = /^[A-Za-z0-9_-]{8,64}$/;
/** 旧版本自动生成的 8 位纯数字默认 PIN：读取时升级，避免长期弱口令。 */
const LEGACY_DEFAULT_RE = /^\d{8}$/;

function root() {
  return join(process.env.DSH_HOME ?? join(homedir(), '.dsh'), 'mobile-remote');
}

const SETTINGS = {
  proxyPort: 3086,
  lanEnabled: true,
  lanAuthEnabled: true,
  lanIpOverride: '',
  tunnelMode: 'quick', // quick | cloudflare | custom | manual
  customCommand: '',
  manualUrl: '',
  cloudflareToken: '',
  cloudflareUrl: '',
  tunnelEnabled: false, // 公网访问的用户意图：与「当前是否在跑」分开
};

export function homeDir() {
  return root();
}

/** 是否已有用户设置文件（用于判断是否首次运行）。 */
export async function hasSettings() {
  try {
    await readFile(join(root(), 'settings.json'), 'utf8');
    return true;
  } catch { return false; }
}

/** 目录固定 0700，避免同机其他用户读取 PIN。 */
async function ensureDir() {
  const dir = root();
  await mkdir(dir, { recursive: true, mode: 0o700 });
  try { await chmod(dir, 0o700); } catch { /* 非 POSIX 平台忽略 */ }
  return dir;
}

export async function readSettings() {
  try {
    const raw = JSON.parse(await readFile(join(root(), 'settings.json'), 'utf8'));
    return { ...SETTINGS, ...(raw && typeof raw === 'object' ? raw : {}) };
  } catch {
    return { ...SETTINGS };
  }
}

export async function writeSettings(patch) {
  const next = { ...(await readSettings()), ...patch };
  const dir = await ensureDir();
  await writeFile(join(dir, 'settings.json'), JSON.stringify(next, null, 2), { mode: 0o600 });
  await chmod(join(dir, 'settings.json'), 0o600);
  return next;
}

export async function resetSettings() {
  await rm(join(root(), 'settings.json'), { force: true });
  return { ...SETTINGS };
}

function pinPath(kind) {
  return join(root(), kind === 'public' ? 'token-public' : 'token-lan');
}

export function newPin() {
  // 12 位十进制（约 40 bit）；配合统一限速与锁定，足以覆盖局域网/隧道场景。
  // 公网长期暴露时仍建议用「自定义密码」设置为更长的字母数字串。
  return String(randomInt(100_000_000_000, 1_000_000_000_000));
}

/**
 * PIN 文件格式：`random:<value>` 或 `custom:<value>`。
 * 旧版本写入的是裸值，按 random 处理；其中 8 位纯数字默认值读取时升级。
 */
async function readPinRecord(kind) {
  try {
    const raw = (await readFile(pinPath(kind), 'utf8')).trim();
    if (!raw) return null;
    const m = /^(random|custom):(.+)$/.exec(raw);
    const value = m ? m[2] : raw;
    if (!PIN_RE.test(value)) return null;
    return { value, custom: m ? m[1] === 'custom' : false, legacy: !m };
  } catch { return null; }
}

async function writePin(kind, value, { custom = false } = {}) {
  const dir = await ensureDir();
  const path = pinPath(kind);
  await writeFile(path, `${custom ? 'custom' : 'random'}:${value}`, { mode: 0o600 });
  await chmod(path, 0o600);
  return value;
}

export async function getPin(kind) {
  const rec = await readPinRecord(kind);
  if (rec) {
    // 旧版本自动生成的 8 位纯数字默认 PIN：升级为当前更强默认值。
    if (rec.legacy && !rec.custom && LEGACY_DEFAULT_RE.test(rec.value)) {
      return writePin(kind, newPin(), { custom: false });
    }
    return rec.value;
  }
  return writePin(kind, newPin(), { custom: false });
}

export async function rotatePin(kind) {
  return writePin(kind, newPin(), { custom: false });
}

export async function setCustomPin(kind, value) {
  const v = String(value ?? '').trim();
  if (v === '') return rotatePin(kind);
  if (!PIN_RE.test(v)) {
    throw new Error('PIN must be 8–64 letters, digits, - or _ / 密码必须为 8–64 位字母、数字、- 或 _');
  }
  return writePin(kind, v, { custom: true });
}

/** 是否为用户自定义（而非随机生成）的密码。用于面板提示，不回显密码本身。 */
export async function isCustomPin(kind) {
  const rec = await readPinRecord(kind);
  return rec?.custom === true;
}

export async function resetAll() {
  await resetSettings();
  return {
    lan: await rotatePin('lan'),
    public: await rotatePin('public'),
  };
}
