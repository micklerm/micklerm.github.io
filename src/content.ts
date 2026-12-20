const modules=import.meta.glob('../src/posts/*.{md,mdx,astro}',{eager:true}) as Record<string,any>
export const posts=Object.entries(modules).map(([path,mod])=>({
  slug:path.split('/').pop()!.split('.')[0], ...mod.frontmatter,custom:path.endsWith(".astro"),Content:mod.Content ?? mod.default
})).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date))
