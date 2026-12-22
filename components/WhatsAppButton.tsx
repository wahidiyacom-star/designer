import { waLink } from '@/lib/whatsapp';

/** ক্লিক করলে WhatsApp-এ ক্লায়েন্টের নম্বরে তৈরি বার্তা খুলে যায় — পাঠানো হয় আপনি Send চাপলে */
export default function WhatsAppButton({ mobile, text, label, size = 'sm' }: { mobile: string; text: string; label?: string; size?: 'sm' | 'md' }) {
  return (
    <a
      href={waLink(mobile, text)}
      target="_blank"
      rel="noreferrer"
      title="WhatsApp-এ পাঠান"
      className={`btn ${size === 'sm' ? 'btn-sm' : ''} btn-wa`}
    >
      <svg viewBox="0 0 24 24" width={size === 'sm' ? 15 : 18} height={size === 'sm' ? 15 : 18} aria-hidden style={{ verticalAlign: '-0.2em' }}>
        <path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4a.4.4 0 0 0 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.1.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.2c0-.1-.2-.2-.4-.3Z" />
      </svg>
      {label && <span className="ms-1">{label}</span>}
    </a>
  );
}
