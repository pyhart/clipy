import { MODULES, USE_CASES } from './catalog.js';
import { PAGES, TEMPLATES, TOPICS, TRUST } from './company.js';
import { DOC_GROUPS, LESSONS } from './docs.js';
import { COMPARISONS, CONVERSIONS, INTEGRATIONS, PLATFORMS, POSTS, TOOLS } from './site.js';

/* Every public page in one list. The page of all pages, the site editor, the sitemap and the titles in Google use it. */
const sub = (base, list, name = 'name') => list.map((x) => [`${base}/${x.slug}`, x[name]]);
export const SITE_PAGES = [
  ['Main', [['/', 'Home'], ['/how-it-works', 'How it works'], ['/pricing', 'Pricing'], ['/campaigns', 'Open campaigns'], ['/signup', 'Sign up'], ['/login', 'Log in'], ['/help', 'Help center']]],
  ['Clipy', PAGES],
  ['Topics', [['/topics', 'All topics'], ...sub('/topics', TOPICS, 'title')]],
  ['Customers', [['/customers', 'All customers'], ...sub('/customers', USE_CASES, 'title')]],
  ['Features', [['/modules', 'All features'], ...sub('/modules', MODULES)]],
  ['Apps', [['/platforms', 'All apps'], ...sub('/platforms', PLATFORMS)]],
  ['What to clip', [['/convert', 'All ideas'], ...sub('/convert', CONVERSIONS)]],
  ['Free course', [['/learn', 'All lessons'], ...sub('/learn', LESSONS, 'title')]],
  ['Templates', [['/templates', 'All templates'], ...sub('/templates', TEMPLATES, 'title')]],
  ['Free tools', [['/tools', 'All tools'], ...sub('/tools', TOOLS)]],
  ['Safety', [['/trust', 'Safety'], ...sub('/trust', TRUST, 'title')]],
  ['Compare', [['/compare', 'All comparisons'], ...COMPARISONS.map((c) => [`/compare/${c.slug}`, `${c.name} or Clipy`])]],
  ['Integrations', [['/integrations', 'All integrations'], ...sub('/integrations', INTEGRATIONS)]],
  ...DOC_GROUPS.map(([g, list], i) => [`Guides: ${g.charAt(0).toLowerCase()}${g.slice(1)}`, [...(i ? [] : [['/docs', 'All guides']]), ...sub('/docs', list, 'title')]]),
  ['Blog', [['/blog', 'All posts'], ...sub('/blog', POSTS, 'title')]]
];
