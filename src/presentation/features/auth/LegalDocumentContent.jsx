export function LegalDocumentContent({ text, headingLevel = 3 }) {
  return text.split(/\n\s*\n/).map((paragraph, index) => <LegalSection key={index} text={paragraph} headingLevel={headingLevel} />);
}

function LegalSection({ text, headingLevel }) {
  const [firstLine, ...body] = text.split("\n");
  const Heading = headingLevel === 2 ? "h2" : "h3";
  if (/^\d{1,2}\.\s/.test(firstLine) && body.length) {
    return (
      <section className="mb-6">
        <Heading className="mb-2 text-base font-semibold text-white/90">{firstLine}</Heading>
        <p className="whitespace-pre-line break-words"><LegalParagraph text={body.join("\n")} /></p>
      </section>
    );
  }
  return <p className="mb-4 whitespace-pre-line break-words"><LegalParagraph text={text} /></p>;
}

function LegalParagraph({ text }) {
  return text.split(/([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})/i).map((part, index) => (
    index % 2
      ? <a key={index} href={`mailto:${part}`} className="break-all text-white underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-white">{part}</a>
      : part
  ));
}
