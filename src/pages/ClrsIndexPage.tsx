import { useLayoutEffect } from 'react';
import { ChevronRight } from 'lucide-react';
import { Link, useLocation, useNavigationType } from 'react-router-dom';
import {
  getClrsChaptersByPart,
  getClrsIndex,
  getClrsParts,
  countClrsReady,
} from '../lib/clrs';
import './library.css';

export function ClrsIndexPage() {
  const index = getClrsIndex();
  const parts = getClrsParts();
  const { ready, total } = countClrsReady();
  const navigation = useNavigationType();
  const { hash, key } = useLocation();

  useLayoutEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else if (navigation === 'PUSH') window.scrollTo(0, 0);
  }, [hash, key, navigation]);

  return (
    <main className="library-page">
      <header className="library-mast">
        <div className="library-shell library-directory-intro">
          <h1>{index.title}</h1>
          <p>{index.subtitle}</p>
          <span>全书 {total} 章，已收录 {ready} 章</span>
        </div>
      </header>

      <div className="library-shell library-contents">
        <nav className="library-part-nav" aria-labelledby="part-nav-title">
          <h2 id="part-nav-title">跳到各部分</h2>
          <ul>
            {parts.map((part) => (
              <li key={part.id}>
                <a href={`#${part.id}`}><span>{part.roman}</span>{part.name}</a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="library-chapters">
          <p className="library-review-note">“已校订”指章节内容经过校订，不表示个人阅读进度。</p>
          {parts.map((part) => (
            <section key={part.id} id={part.id} className="library-part">
              <h2><span>第 {part.roman} 部分</span>{part.name}</h2>
              <ul className="library-list">
                {getClrsChaptersByPart(part.id).map((ch) => {
                  const contents = (
                    <>
                      <span className="library-chapter-number">{ch.number.padStart(2, '0')}</span>
                      <span className="library-row-title">{ch.title}</span>
                      {ch.hasContent ? (
                        <>
                          {ch.reviewed && <span className="library-status">已校订</span>}
                          <ChevronRight className="library-chevron" size={18} aria-hidden="true" />
                        </>
                      ) : <span className="library-status">待写</span>}
                    </>
                  );
                  return (
                    <li key={ch.slug}>
                      {ch.hasContent ? (
                        <Link to={`/clrs/${ch.slug}`} className="library-item">{contents}</Link>
                      ) : <div className="library-item">{contents}</div>}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
