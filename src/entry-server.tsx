import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { AppRoutes } from './App';
import { PACKAGES } from './data/packages';
import { FAQ_ITEMS } from './data/faq';
import { CAB_FAQS } from './data/cabFaqs';
import { SITE_CONFIG } from './config/site';

export function renderRouteHtml(url: string): string {
  return renderToString(
    <StaticRouter location={url}>
      <AppRoutes />
    </StaticRouter>
  );
}

export { PACKAGES, FAQ_ITEMS, CAB_FAQS, SITE_CONFIG };
