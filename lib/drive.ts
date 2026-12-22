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
