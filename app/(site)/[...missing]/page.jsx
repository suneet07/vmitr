import { notFound } from 'next/navigation';

/* Any address that no other page answers gets the website's own "page not found" */
export default function Missing() {
  notFound();
}
