import { fr } from '@/lib/typo';
import type { ConfessionArticle } from '@/lib/confession';

// Texte d'un article de la confession de foi (liste à puces, ou lignes de la
// forme « Le baptême : … » avec le terme en gras). Partagé par la page À propos
// et par les bulles de l'accueil, pour que les deux affichent exactement la
// même chose.
export default function ConfessionBody({ article }: { article: ConfessionArticle }) {
  if (article.list) {
    return (
      <ul className="mt-3 space-y-1.5">
        {article.lines.map((line) => (
          <li key={line} className="flex gap-2.5 text-[15px] leading-relaxed text-gn-ink/80">
            <span className="mt-[0.6em] h-1.5 w-1.5 shrink-0 rounded-full bg-gn-gold" aria-hidden="true" />
            <span>{fr(line)}</span>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <div className="mt-3 space-y-2">
      {article.lines.map((line) => {
        const labelled = article.labelled ? line.match(/^([^:]+) : (.*)$/) : null;
        return (
          <p key={line} className="text-[15px] leading-relaxed text-gn-ink/80">
            {labelled ? (
              <>
                <strong className="font-semibold text-gn-ink">{labelled[1]}&nbsp;:</strong> {fr(labelled[2])}
              </>
            ) : (
              fr(line)
            )}
          </p>
        );
      })}
    </div>
  );
}
