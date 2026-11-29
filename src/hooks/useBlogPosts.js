/**
 * TanStack Query hooks for published & admin strategy blog posts.
 */
import { useQuery } from '@tanstack/react-query';
import { INITIAL_BLOG_POSTS } from '@/data/blogPosts';
import { fetchBlogPosts } from '@/services/api';

export function useBlogPosts(includeDrafts = false) {
  const query = useQuery({
    queryKey: ['blog-posts', includeDrafts ? 'admin' : 'public'],
    queryFn: () => fetchBlogPosts(includeDrafts),
    placeholderData: includeDrafts
      ? INITIAL_BLOG_POSTS
      : INITIAL_BLOG_POSTS.filter((p) => p.published !== false),
    staleTime: 5 * 60 * 1000,
  });

  return {
    posts: query.data || INITIAL_BLOG_POSTS,
    isLoading: query.isLoading,
    refetch: query.refetch,
  };
}
