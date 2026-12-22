/**
 * পাতার একটা অংশের PNG ছবি (WhatsApp-এ ছবি হিসেবে পাঠানোর জন্য), শুধু ব্রাউজারে।
 * লাগবে: npm i html-to-image
 *
 * অন্য পাতার ছবি লাগলে (যেমন তালিকা থেকে ইনভয়েসের ছবি) সেই প্রিন্ট পাতাটা লুকানো
 * iframe-এ খোলা হয়; সেই পাতায় একবার registerCapture() ডেকে রাখতে হয়।
 */

declare global {
  interface Window {
    __waCapture?: () => Promise<string>;
  }
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** এই পাতার selector অংশ → PNG data URL */
export async function captureElement(selector = ".sheet"): Promise<string> {
  const el = document.querySelector<HTMLElement>(selector);
  if (!el) throw new Error(`"${selector}" পাওয়া যায়নি`);
  try {
    await document.fonts?.ready;
  } catch {
    /* fonts API না থাকলে সমস্যা নেই */
  }
  await wait(250); // বারকোড বা ছবি আঁকা শেষ হওয়ার সময়
  const { toPng } = await import("html-to-image");
  const narrow = el.offsetWidth < 450; // ৮০ মিমি রিসিট হলে বেশি স্পষ্ট
  return toPng(el, { pixelRatio: narrow ? 3 : 2, backgroundColor: "#ffffff", cacheBust: true, style: { margin: "0", boxShadow: "none" } });
}

/** প্রিন্ট পাতায় একবার ডাকুন, যাতে অন্য পাতা থেকে এর ছবি তোলা যায় */
export function registerCapture(selector = ".sheet") {
  window.__waCapture = () => captureElement(selector);
}

const toBlob = async (u: string) => (await fetch(u)).blob();

export async function captureImage(img: { url?: string; selector?: string }): Promise<Blob> {
  if (!img.url) return toBlob(await (img.selector ? captureElement(img.selector) : (window.__waCapture ?? captureElement)()));
  const f = document.createElement("iframe");
  f.setAttribute("aria-hidden", "true");
  f.tabIndex = -1;
  // পর্দার ভেতরে কিন্তু প্রায় অদৃশ্য; পর্দার বাইরে রাখলে ব্রাউজার আঁকা থামিয়ে দিতে পারে
  f.style.cssText = "position:fixed;left:0;top:0;width:1000px;height:1500px;border:0;opacity:0.01;z-index:-1;pointer-events:none";
  f.src = img.url;
  document.body.appendChild(f);
  try {
    const started = Date.now();
    for (;;) {
      const w = f.contentWindow;
      if (w && w.document.readyState === "complete" && typeof w.__waCapture === "function") return toBlob(await w.__waCapture());
      if (Date.now() - started > 20000) throw new Error("timeout");
      await wait(150);
    }
  } finally {
    f.remove();
  }
}

export function canShareFiles(): boolean {
  try {
    const probe = new File([new Blob(["x"], { type: "image/png" })], "x.png", { type: "image/png" });
    return typeof navigator !== "undefined" && !!navigator.canShare && navigator.canShare({ files: [probe] });
  } catch {
    return false;
  }
}

export const canCopyImage = () => typeof window !== "undefined" && "ClipboardItem" in window && !!navigator.clipboard?.write;

export async function copyImage(blob: Blob): Promise<boolean> {
  if (!canCopyImage()) return false;
  try {
    await navigator.clipboard.write([new ClipboardItem({ [blob.type || "image/png"]: blob })]);
    return true;
  } catch {
    return false;
  }
}

export function downloadBlob(blob: Blob, fileName: string) {
  const u = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = u;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 3000);
}

/** ফোন বা ট্যাবলেট (আঙুলে চালানো) কিনা */
export const isTouch = () => typeof window !== "undefined" && !!window.matchMedia?.("(pointer: coarse)").matches;
