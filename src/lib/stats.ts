/**
 * Column layout for the home-page stats strip, shared by the site and the admin preview so they
 * always match. Full class names are written out so Tailwind can see them.
 */
export function statsGridClass(count: number): string {
  switch (count) {
    case 1:
      return "grid-cols-1";
    case 2:
      return "grid-cols-2 md:divide-x";
    case 3:
      return "grid-cols-2 md:grid-cols-3 md:divide-x";
    case 5:
      return "grid-cols-2 md:grid-cols-3 lg:grid-cols-5 lg:divide-x";
    case 6:
      return "grid-cols-2 md:grid-cols-3 lg:grid-cols-6 lg:divide-x";
    default:
      return "grid-cols-2 md:grid-cols-4 md:divide-x";
  }
}
