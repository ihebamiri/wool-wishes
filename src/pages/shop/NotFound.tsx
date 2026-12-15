import { Link } from 'react-router-dom';
import { ProductArt } from '../../art/ProductArt';
import { CatPeek } from '../../art/Critters';
import { useDocumentTitle } from '../../lib/hooks';

export default function NotFound() {
  useDocumentTitle('Lost');
  return (
    <div className="page notfound">
      <div className="notfound__art" aria-hidden="true">
        <ProductArt art="yarn" />
        <CatPeek className="notfound__cat" />
      </div>
      <p className="mono notfound__code">error 404 · page_tangled.exe</p>
      <h1>This page got all tangled up</h1>
      <p className="muted">The cat played with it a little too much. Let’s go somewhere cuter.</p>
      <Link className="btn btn--ink" to="/">
        Take me home
      </Link>
    </div>
  );
}
