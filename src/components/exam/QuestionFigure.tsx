/**
 * The diagram that travels with a question — biology figures, chemistry
 * apparatus, physics circuits. Renders nothing when the question has no
 * image (text-only questions are untouched), and the alt text is the
 * question's own text so the figure is never a bare image to a screen reader.
 */
export default function QuestionFigure({
  imageUrl,
  alt,
  className = "",
}: {
  imageUrl: string | null | undefined;
  alt: string;
  className?: string;
}) {
  if (!imageUrl) return null;
  // A plain <img> is deliberate: diagrams come from whatever CDN the ingest
  // pipeline is configured with (Supabase Storage, Cloudinary, …), so
  // next/image's allow-list would need one remotePattern per host. The image
  // is lazy-loaded, sized by object-contain, and absent on text-only questions.
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={imageUrl}
      alt={alt}
      loading="lazy"
      className={`max-h-72 w-auto rounded-lg border border-line bg-bg object-contain ${className}`}
    />
  );
}