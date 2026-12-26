import { useId, useState } from 'react';
import { useTexts } from '../useTexts';

export function Faq() {
  const { t } = useTexts();
  return (
    <>
      <h2>{t.faq.title}</h2>
      <div className="questions">
        {t.faq.list.map((item, i) => (
          <Question key={i} {...item} />
        ))}
      </div>
    </>
  );
}

function Question({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div>
      <button aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        {question}
      </button>
      <div id={id}>
        <p>{answer}</p>
      </div>
    </div>
  );
}
