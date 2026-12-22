// Google Drive লিংক → ছবি দেখানোর ঠিকানা (ক্লায়েন্ট ও সার্ভার দুই জায়গাতেই চলে)
// শর্ত: Drive-এ ফাইলটি "Anyone with the link → Viewer" করে শেয়ার করা থাকতে হবে।

/** Drive-এর যেকোনো লিংক থেকে ফাইলের ID */
export function driveId(url: string): string | null {
  const u = (url || '').trim();
  if (!u) return null;
  const m =
    /drive\.google\.com\/file\/d\/([\w-]{10,})/.exec(u) ||
    /drive\.google\.com\/(?:open|uc|thumbnail)\?(?:.*&)?id=([\w-]{10,})/.exec(u) ||
    /docs\.google\.com\/\w+\/d\/([\w-]{10,})/.exec(u) ||
    /googleusercontent\.com\/d\/([\w-]{10,})/.exec(u);
  return m ? m[1] : null;
}

/** ছবি হিসেবে দেখানোর URL; Drive লিংক না হলে সরাসরি ছবির লিংক ধরে নেয় */
export function imageSrc(url: string, width = 1200): string {
  const id = driveId(url);
  if (id) return `https://drive.google.com/thumbnail?id=${id}&sz=w${width}`;
  return /^https?:\/\//i.test(url || '') ? url : '';
}

/** বড় করে দেখার / খোলার লিংক */
export function openLink(url: string): string {
  const id = driveId(url);
  return id ? `https://drive.google.com/file/d/${id}/view` : url;
}

export const isHttpUrl = (u: string) => !u || /^https?:\/\/\S+$/i.test(u.trim());

/** Behance প্রজেক্ট পেজের লিংক (behance.net/gallery/১২৩৪৫/…) থেকে প্রজেক্ট ID — ছবির সরাসরি লিংক হলে null */
export function behanceProjectId(url: string): string | null {
  const m = /behance\.net\/(?:gallery|embed\/project)\/(\d{5,})/i.exec((url || '').trim());
  return m ? m[1] : null;
}

/** Behance প্রজেক্ট পেজের ভেতরে দেখানোর (embed) ঠিকানা */
export const behanceEmbed = (id: string) => `https://www.behance.net/embed/project/${id}?ilo0=1`;
export const behanceLink = (id: string) => `https://www.behance.net/gallery/${id}`;

/** Drive ফোল্ডারের লিংক থেকে ID */
export function driveFolderId(url: string): string | null {
  const m = /drive\.google\.com\/(?:drive\/(?:u\/\d+\/)?folders\/|open\?id=)([\w-]{10,})/.exec((url || '').trim());
  return m && /folders\//.test(url) ? m[1] : null;
}

/** সাইটের ভেতরে পপআপে দেখানোর ঠিকানা — Behance প্রজেক্ট, Drive ফাইল/ফোল্ডার; অন্যথায় null */
export function embedUrl(url: string): { kind: 'behance' | 'drive' | 'folder'; src: string } | null {
  const be = behanceProjectId(url);
  if (be) return { kind: 'behance', src: behanceEmbed(be) };
  const fo = driveFolderId(url);
  if (fo) return { kind: 'folder', src: `https://drive.google.com/embeddedfolderview?id=${fo}#grid` };
  const id = driveId(url);
  if (id) return { kind: 'drive', src: `https://drive.google.com/file/d/${id}/preview` };
  return null;
}
