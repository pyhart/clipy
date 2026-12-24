import { Fragment, jsx as one, jsxs as many } from 'react/jsx-runtime';
import { edit, named } from './runtime.js';

export { Fragment };
export const jsx = (type, props, key) => named(one(type, edit(type, props), key), props);
export const jsxs = (type, props, key) => named(many(type, edit(type, props), key), props);
