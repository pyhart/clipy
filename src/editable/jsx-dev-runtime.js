import { Fragment, jsxDEV as make } from 'react/jsx-dev-runtime';
import { edit, named } from './runtime.js';

export { Fragment };
export const jsxDEV = (type, props, ...rest) => named(make(type, edit(type, props), ...rest), props);
