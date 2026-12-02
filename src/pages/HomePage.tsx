import { useLayoutEffect, useRef } from 'react';
import { ArrowRight, BookOpen, ChevronRight, NotebookPen } from 'lucide-react';
import { Link, useLocation, useNavigationType } from 'react-router-dom';
import { useProgress } from '../hooks/useProgress';
import { getBankFile, getBanksIndex } from '../lib/banks';
import { countClrsReady, getClrsIndex } from '../lib/clrs';
import { countEssaysReady, getEssayIndex } from '../lib/essays';
import './library.css';

const leftRun = [2, 4, 7];
const rightRun = [1, 5, 6];
const mergedRun = [...leftRun, ...rightRun].sort((a, b) => a - b);

function NumberStrip({ values }: { values: number[] }) {
  return (
    <div className="library-number-strip">
      {values.map((value) => (
        <span key={value} className={leftRun.includes(value) ? 'from-left' : undefined}>
          {value}
        </span>
      ))}
    </div>
  );
}

function MergeExample() {
  return (
    <figure className="library-example">
      <figcaption>
        <strong>归并排序</strong>
        <Link to="/clrs/02-getting-started">
          第 2 章：算法基础 <ChevronRight size={16} aria-hidden="true" />
        </Link>
      </figcaption>
      <div role="img" aria-label="左段 2、4、7 与右段 1、5、6 合并，得到有序序列 1、2、4、5、6、7。">
        <div className="library-input-runs">
          <div><span>左段</span><NumberStrip values={leftRun} /></div>
          <div><span>右段</span><NumberStrip values={rightRun} /></div>
        </div>
        <svg className="library-merge-lines" viewBox="0 0 400 44" preserveAspectRatio="none" aria-hidden="true">
          <path d="M94 0v9q0 9 9 9h87q10 0 10 10v10M306 0v9q0 9-9 9h-87q-10 0-10 10m-6 4 6 6 6-6" />
        </svg>
        <NumberStrip values={mergedRun} />
        <p className="library-merge-result">合并结果</p>
      </div>
    </figure>
  );
}

const { banks } = getBanksIndex();
const clrs = getClrsIndex();
const clrsCount = countClrsReady();
const essays = getEssayIndex();
const essayCount = countEssaysReady();

export function HomePage() {
  const { isRound1Done } = useProgress();
  const practiceRef = useRef<HTMLElement>(null);
  const { hash, key } = useLocation();
  const navigation = useNavigationType();

  useLayoutEffect(() => {
    if (hash === '#practice') {
      practiceRef.current?.focus({ preventScroll: true });
      practiceRef.current?.scrollIntoView();
    } else if (!hash && navigation === 'PUSH') {
      window.scrollTo(0, 0);
    }
  }, [hash, key, navigation]);

  return (
    <main className="library-page">
      <header className="library-mast">
        <div className="library-shell library-hero">
          <div className="library-intro">
            <h1>算法学习与练习</h1>
            <p>按专题刷题，记录每一遍练习。遇到不熟悉的解法，翻开《算法导论》和专题解析，一步步理清思路。</p>
            <Link to="/bank/base" className="library-primary">
              进入基础训练题 <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>
          <MergeExample />
        </div>
      </header>

      <div className="library-shell library-home-sections">
        <section id="practice" ref={practiceRef} tabIndex={-1} aria-labelledby="practice-title">
          <div className="library-section-heading">
            <h2 id="practice-title">练习题库</h2>
            <p>个人进度按第一遍完成的题数统计</p>
          </div>
          <ul className="library-list">
            {banks.map((bank) => {
              const done = getBankFile(bank.id)?.problems.reduce(
                (count, p) => count + Number(isRound1Done(p.bankId, p.slug)), 0,
              ) ?? 0;
              return (
                <li key={bank.id}>
                  <Link to={`/bank/${bank.id}`} className="library-bank">
                    <div>
                      <h3>{bank.name}</h3>
                      <p>{bank.description}</p>
                    </div>
                    <div className="library-progress">
                      <span>已完成 <strong>{done}</strong> / {bank.totalCount} 题</span>
                      <progress value={done} max={bank.totalCount} aria-label={`${bank.name}第一遍完成进度`} />
                    </div>
                    <ChevronRight className="library-chevron" size={20} aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="readings-title">
          <div className="library-section-heading"><h2 id="readings-title">阅读与解析</h2></div>
          <div className="library-reading-links">
            <Link to="/clrs" className="library-reading-link">
              <BookOpen size={26} strokeWidth={1.6} aria-hidden="true" />
              <div>
                <h3>{clrs.title}</h3>
                <p>{clrs.subtitle}</p>
                <span>已收录 {clrsCount.ready}/{clrsCount.total} 章</span>
              </div>
              <ChevronRight className="library-chevron" size={20} aria-hidden="true" />
            </Link>
            <Link to="/essays" className="library-reading-link">
              <NotebookPen size={26} strokeWidth={1.6} aria-hidden="true" />
              <div>
                <h3>{essays.title}</h3>
                <p>{essays.subtitle}</p>
                <span>已收录 {essayCount.ready}/{essayCount.total} 篇</span>
              </div>
              <ChevronRight className="library-chevron" size={20} aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
