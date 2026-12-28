import { Children, Fragment, cloneElement } from 'react';

const flat = nodes => Children.toArray(nodes).flatMap(node => (node.type === Fragment ? flat(node.props.children) : [node]));

/* A table. On a phone, one with four or more columns (or `stack`) shows each row as a small block:
   the first cell is its title, and every other cell carries the name of its column. Give it a <thead> and a <tbody>. */
export default function Table({ stack, className = '', children, ...rest }) {
  const [head, body] = flat(children);
  const titles = flat(head.props.children.props.children);
  const numbers = titles.filter(({ props }) => props.className === 'num').length > 1; /* these go two on a line */
  const names = titles.map(({ props }) => (typeof props.children === 'string' ? props.children : undefined));
  const rows = flat(body.props.children).map(row => cloneElement(row, {}, flat(row.props.children).map((cell, index) => cloneElement(cell, { 'data-name': index ? names[index] : undefined }))));
  return <div className={`table${stack ?? names.length > 3 ? ' stack-rows' : ''}${numbers ? ' numbers' : ''} ${className}`.trim()} {...rest}><table>{head}{cloneElement(body, {}, rows)}</table></div>;
}
