const modules=import.meta.glob('../src/posts/*.{md,mdx}',{eager:true}) as Record<string,any>
export const posts=Object.entries(modules).map(([path,mod])=>({
  slug:path.split('/').pop()!.split('.')[0], ...mod.frontmatter,Content:mod.Content
})).sort((a,b)=>['threshold','permissions','corridor'].indexOf(a.slug)-['threshold','permissions','corridor'].indexOf(b.slug))
