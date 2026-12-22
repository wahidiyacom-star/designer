'use client';

import { useEffect } from 'react';
import { registerCapture } from '@/lib/capture';

/** প্রিন্ট পাতায় বসানো থাকে, যাতে তালিকা থেকে (লুকানো iframe-এ) এই পাতার ছবি তোলা যায় */
export default function RegisterCapture({ selector = '#print-doc' }: { selector?: string }) {
  useEffect(() => {
    registerCapture(selector);
    return () => {
      delete window.__waCapture;
    };
  }, [selector]);
  return null;
}
