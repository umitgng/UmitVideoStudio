// Font files imported from code become URLs (Remotion's bundler: asset/resource).
declare module "*.woff2" {
  const url: string;
  export default url;
}
