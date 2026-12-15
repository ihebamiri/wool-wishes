import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Cat, CatPeek, Frog, Heart, LilyPad, Sparkle, YarnBall } from '../../art/Critters';
import { ProductArt } from '../../art/ProductArt';
import { ArrowDoodle, Loader, Marquee, SplitLink, Window } from '../../components/Bits';
import { IconChat, IconHand, IconInsta, IconBasket } from '../../components/Icons';
import { ProductCard } from '../../components/ProductCard';
import { useDocumentTitle, useLoad, useLookAt } from '../../lib/hooks';
import { CATEGORIES, SHOP } from '../../lib/shop';
import { store } from '../../lib/store';
import type { ArtKey, CategoryId } from '../../lib/types';

const FOLDER_ART: Record<CategoryId, ArtKey> = {
  bags: 'granny-bag',
  charms: 'cherry',
  plushies: 'bunny',
  accessories: 'daisy',
  wearables: 'top',
  home: 'sunflower',
};

export default function Home() {
  useDocumentTitle('');
  const { data: products, loading } = useLoad(() => store.listProducts(), []);
  const featured = useMemo(() => {
    const list = products ?? [];
    const f = list.filter((p) => p.featured);
    return (f.length >= 4 ? f : [...f, ...list.filter((p) => !p.featured)]).slice(0, 4);
  }, [products]);
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    (products ?? []).forEach((p) => m.set(p.category, (m.get(p.category) ?? 0) + 1));
    return m;
  }, [products]);

  return (
    <>
      <Hero />
      <Marquee items={['handmade with love', 'custom orders open', 'pay in person', 'one of a kind', 'meow', 'ribbit']} />

      <section className="section page">
        <div className="section__head">
          <div>
            <span className="eyebrow">fresh off the hook</span>
            <h2 className="section__title">
              New in the <em>lab</em>
            </h2>
          </div>
          <SplitLink to="/shop">Shop all</SplitLink>
        </div>
        {loading ? (
          <Loader />
        ) : (
          <div className="grid-products grid-products--teaser">
            {featured.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        )}
      </section>

      <section className="section page">
        <div className="section__head">
          <div>
            <span className="eyebrow">C:\wool_wishes\creations</span>
            <h2 className="section__title">
              Browse the <em>folders</em>
            </h2>
          </div>
          <p className="note section__note">
            click one!
            <ArrowDoodle />
          </p>
        </div>
        <div className="folders">
          {CATEGORIES.map((c, i) => (
            <Link key={c.id} to={`/shop?c=${c.id}`} className={`folder folder--${i % 3}`}>
              <span className="folder__paper">
                <ProductArt art={FOLDER_ART[c.id]} />
              </span>
              <span className="folder__front">
                <span className="folder__name">{c.file}/</span>
                <span className="folder__blurb">{c.blurb}</span>
                <span className="folder__count mono">
                  {counts.get(c.id) ?? 0} {counts.get(c.id) === 1 ? 'item' : 'items'}
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <HowItWorks />
      <CustomDialog />
      <MeetTheLab />
    </>
  );
}

function Hero() {
  const { ref, look } = useLookAt<HTMLDivElement>();
  return (
    <section className="hero page">
      <div className="hero__panel">
        <Sparkle className="hero__spark hero__spark--1" />
        <Sparkle className="hero__spark hero__spark--2" />
        <Sparkle className="hero__spark hero__spark--3" />

        <div className="hero__top">
          <span className="hero__pill">handmade</span>
          <span className="hero__pill">crochet</span>
          <span className="hero__pill hide-sm">one of a kind</span>
          <span className="hero__file mono">crochetology_lab.exe</span>
        </div>

        <h1 className="hero__word" aria-label={SHOP.name}>
          <span className="hero__word-line" aria-hidden="true">
            w<YarnBall className="hero__o" color="#fffdf6" tight />ol
          </span>
          <span className="hero__word-line hero__word-line--2" aria-hidden="true">
            wishes
          </span>
        </h1>

        <div className="hero__cta">
          <SplitLink to="/shop" ink>
            Shop creations
          </SplitLink>
          <SplitLink to="/custom">Custom order</SplitLink>
        </div>

        <div className="hero__stage">
          <div className="hero__stickers">
            <div className="sticker hero__sticker" style={{ ['--i' as string]: 0 }}>
              <span>
                <strong>100%</strong>
                <small>handmade</small>
              </span>
            </div>
            <div className="sticker hero__sticker" style={{ ['--i' as string]: 1 }}>
              <span>
                <strong>1 of 1</strong>
                <small>pieces</small>
              </span>
            </div>
            <div className="sticker hero__sticker" style={{ ['--i' as string]: 2 }}>
              <span>
                <strong>0 DT</strong>
                <small>to pay online</small>
              </span>
            </div>
            <p className="note hero__note">
              real yarn,
              <br />
              real love
              <ArrowDoodle />
            </p>
          </div>

          <div className="hero__cat" ref={ref}>
            <div className="hero__ring" aria-hidden="true" />
            <Cat className="hero__cat-svg" lookX={look.x} lookY={look.y} />
            <YarnBall className="hero__cat-yarn" color="#f7c9d3" />
          </div>

          <div className="hero__claim">
            <h2>
              <span>crochet</span>
              <span>meets</span>
              <span>cute</span>
            </h2>
            <p>
              Bags, charms, plushies & little wishes — hooked by hand, stitch by stitch, in our tiny crochetology lab.
            </p>
          </div>
        </div>

        <div className="hero__frog" aria-hidden="true">
          <Frog lookX={look.x} lookY={look.y} />
          <LilyPad className="hero__pad" />
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    { file: 'pick.exe', icon: <IconBasket />, title: 'Pick your favourites', text: 'Add the pieces you love to your basket and send the order — no online payment needed.', tone: undefined },
    { file: 'chat.exe', icon: <IconChat />, title: 'We say hi', text: 'You’ll get a call or a message to confirm colours, pickup or delivery.', tone: 'pink' as const },
    { file: 'hello.exe', icon: <IconHand />, title: 'Meet your piece', text: 'Pick it up or get it delivered, and pay in person when it’s in your hands.', tone: 'butter' as const },
  ];
  return (
    <section className="section page">
      <div className="section__head section__head--center">
        <span className="eyebrow">how it works</span>
        <h2 className="section__title">
          Easy as <em>1, 2, meow</em>
        </h2>
      </div>
      <ol className="steps">
        {steps.map((s, i) => (
          <li key={s.file} className="steps__item" style={{ ['--i' as string]: i }}>
            <Window title={s.file} tone={s.tone}>
              <div className="steps__icon">{s.icon}</div>
              <span className="steps__num mono">0{i + 1}</span>
              <h3>{s.title}</h3>
              <p className="muted">{s.text}</p>
            </Window>
          </li>
        ))}
      </ol>
    </section>
  );
}

const PLEAS = [
  'do you want a custom piece?',
  'are you sure? 🥺',
  'pretty please?',
  'the cat is sad now…',
  'think of the cute possibilities!',
  'ok the YES button is right there :)',
];

function CustomDialog() {
  const [no, setNo] = useState(0);
  const navigate = useNavigate();
  const yesScale = 1 + Math.min(no, 5) * 0.16;
  const noScale = Math.max(0.45, 1 - no * 0.12);
  return (
    <section className="section page custom-cta">
      <div className="custom-cta__wrap">
        <CatPeek className={`custom-cta__cat ${no > 2 ? 'is-sad' : ''}`} />
        <Window title="custom_order.exe" tone="pink" className="custom-cta__window" bodyClass="custom-cta__body">
          <p className="custom-cta__q mono" aria-live="polite">
            {PLEAS[Math.min(no, PLEAS.length - 1)]}
          </p>
          <p className="muted custom-cta__sub">
            Your idea, your colours, your size. Tell us what you dream of and we’ll crochet it into real life.
          </p>
          <div className="custom-cta__btns">
            <button className="btn btn--butter" style={{ transform: `scale(${yesScale})` }} onClick={() => navigate('/custom')}>
              YES
            </button>
            {no < PLEAS.length - 1 && (
              <button className="btn btn--milk btn--sm" style={{ transform: `scale(${noScale})` }} onClick={() => setNo((n) => n + 1)}>
                NO
              </button>
            )}
          </div>
        </Window>
        <Heart className="custom-cta__heart custom-cta__heart--1" style={{ color: '#f7c9d3' }} />
        <Heart className="custom-cta__heart custom-cta__heart--2" style={{ color: '#cfe5c2' }} />
      </div>
    </section>
  );
}

function MeetTheLab() {
  return (
    <section className="section page meet">
      <Window title="about_the_maker.txt" tone="milk" className="meet__window" bodyClass="meet__body">
        <div className="meet__text">
          <span className="eyebrow">behind the hooks</span>
          <h2 className="section__title">
            A tiny <em>crochetology lab</em>
          </h2>
          <p>
            Wool Wishes started with one hook, a ball of yarn and a lot of cherry charms. Today every bag, plushie and
            keychain is still made by hand — slowly, carefully, with a cat supervising and a frog cheering from the
            shelf.
          </p>
          <p>
            Want to see pieces before they drop, behind-the-scenes and new colours? Come say hi on Instagram.
          </p>
          <a className="btn btn--pink" href={SHOP.instagramUrl} target="_blank" rel="noreferrer">
            <IconInsta width={20} /> @{SHOP.instagram}
          </a>
        </div>
        <div className="meet__art" aria-hidden="true">
          <div className="meet__blob" />
          <Cat className="meet__cat" fur="#f4e3cf" bow={false} />
          <Frog className="meet__frog" accessory="hat" />
          <YarnBall className="meet__yarn" color="#b9d7a5" />
        </div>
      </Window>
    </section>
  );
}
