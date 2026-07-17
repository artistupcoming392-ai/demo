import React, { useState } from 'react';
import { BlogPost, BlogComment } from '../types';
import { 
  Heart, MessageSquare, Calendar, User, Clock, 
  Search, ArrowRight, Tag, CornerDownRight, Check, Send
} from 'lucide-react';
import { translateText } from '../data/translationEngine';

interface BlogSectionProps {
  posts: BlogPost[];
  onLikePost: (postId: string) => void;
  onAddComment: (postId: string, comment: Omit<BlogComment, 'id' | 'date'>) => void;
  currentLanguage?: string;
  siteSettings?: any;
}

export default function BlogSection({ posts, onLikePost, onAddComment, currentLanguage = 'en', siteSettings }: BlogSectionProps) {
  const t = (text: string) => translateText(text, currentLanguage, siteSettings?.customTranslations);

  const [selectedCategory, setSelectedCategory] = useState<'all' | 'Technology' | 'Engineering' | 'Horticulture' | 'Industry Insights'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activePost, setActivePost] = useState<BlogPost | null>(null);

  // Comment Form State
  const [commentName, setCommentName] = useState('');
  const [commentCompany, setCommentCompany] = useState('');
  const [commentText, setCommentText] = useState('');
  const [commentSuccess, setCommentSuccess] = useState(false);

  // Filter posts
  const filteredPosts = posts.filter(post => {
    const matchesCategory = selectedCategory === 'all' || post.category === selectedCategory;
    const matchesSearch = post.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          post.excerpt.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          post.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  const handleOpenPost = (post: BlogPost) => {
    setActivePost(post);
    setCommentSuccess(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleClosePost = () => {
    setActivePost(null);
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePost || !commentName.trim() || !commentText.trim()) return;

    onAddComment(activePost.id, {
      authorName: commentName,
      authorCompany: commentCompany || undefined,
      content: commentText
    });

    setCommentSuccess(true);
    setCommentName('');
    setCommentCompany('');
    setCommentText('');

    // Re-sync the activePost with updated comments
    setTimeout(() => {
      setCommentSuccess(false);
    }, 4000);
  };

  // Re-retrieve active post from props to reflect newly added comments & likes in real time
  const currentPost = activePost ? posts.find(p => p.id === activePost.id) || activePost : null;

  return (
    <div id="blog-section" className="space-y-24 pb-20 pt-32">
      
      {/* 1. SECTION INTRO */}
      {!currentPost && (
        <section id="blog-intro" className="w-full max-w-[1400px] mx-auto px-6">
          <div className="text-center space-y-4">
            <span className="text-xs font-bold tracking-widest uppercase text-brand-600 bg-brand-50 px-3.5 py-1.5 rounded-full inline-block">
              {t("Knowledge Hub")}
            </span>
            <h1 className="font-display font-bold text-3xl sm:text-4xl lg:text-5xl text-steel-900 tracking-tight leading-tight">
              {t("Seed Technology & Post-Harvest Articles")}
            </h1>
            <p className="text-steel-600 max-w-2xl mx-auto text-sm sm:text-base font-normal leading-relaxed">
              {t("Read our latest agricultural engineering insights, guides on specific gravity separations, plant layout blueprints, and cold chain handling.")}
            </p>
          </div>
        </section>
      )}

      {/* 2. READ VIEW (IF BLOG SELECTED) */}
      {currentPost && (
        <section id="blog-article-reader" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 animate-in fade-in duration-200">
          <div className="bg-white border border-steel-200/80 rounded-3xl overflow-hidden shadow-lg p-6 sm:p-10 space-y-8">
            
            {/* Action Header */}
            <div className="flex items-center justify-between border-b border-steel-100 pb-5">
              <button
                onClick={handleClosePost}
                className="text-steel-500 hover:text-brand-600 font-bold text-xs flex items-center space-x-1.5 px-3 py-2 rounded-lg hover:bg-steel-50 transition-all cursor-pointer"
              >
                <span>{t("← Back to Article List")}</span>
              </button>
              <span className="bg-brand-50 text-brand-700 text-xs font-semibold px-3 py-1 rounded-md">
                {t(currentPost.category)}
              </span>
            </div>

            {/* Article Heading */}
            <div className="space-y-4">
              <h1 className="font-display font-bold text-2xl sm:text-3xl lg:text-4xl text-steel-900 leading-tight">
                {currentPost.title}
              </h1>
              
              {/* Meta details */}
              <div className="flex flex-wrap items-center gap-y-2 gap-x-4 text-xs text-steel-500 font-medium">
                <span className="flex items-center space-x-1">
                  <User className="w-4.5 h-4.5 text-brand-500" />
                  <span>{currentPost.author}</span>
                </span>
                <span className="flex items-center space-x-1">
                  <Calendar className="w-4.5 h-4.5 text-brand-500" />
                  <span>{currentPost.date}</span>
                </span>
                <span className="flex items-center space-x-1">
                  <Clock className="w-4.5 h-4.5 text-brand-500" />
                  <span>{currentPost.readTime}</span>
                </span>
              </div>
            </div>

            {/* Main Featured Image */}
            <div className="relative rounded-2xl overflow-hidden border border-steel-100 h-80 sm:h-96">
              <img
                src={currentPost.imageUrl}
                alt={`${currentPost.title} - ${siteSettings?.brandName || "Dhiman"} ${siteSettings?.tagline || "Agro Tech"} Ambala Industry Insights`}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
                loading="lazy"
              />
            </div>

            {/* Article Content - Structured Markdown rendering */}
            <article className="prose max-w-none text-steel-700 text-sm sm:text-base leading-relaxed font-normal space-y-5 whitespace-pre-line border-b border-steel-100 pb-8">
              {currentPost.content}
            </article>

            {/* Tags & Interaction controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-4 border-b border-steel-100">
              <div className="flex flex-wrap gap-1.5 items-center">
                <Tag className="w-4 h-4 text-steel-400 mr-1" />
                {currentPost.tags.map((tag, idx) => (
                  <span
                    key={idx}
                    className="bg-steel-50 border border-steel-200 text-steel-600 text-xs font-semibold px-2.5 py-1 rounded-md"
                  >
                    #{tag}
                  </span>
                ))}
              </div>

              <div className="flex items-center space-x-3.5">
                <button
                  onClick={() => onLikePost(currentPost.id)}
                  className="flex items-center space-x-1.5 text-xs font-bold text-rose-600 bg-rose-50 border border-rose-100 px-4 py-2 rounded-xl hover:bg-rose-100 transition-colors cursor-pointer"
                >
                  <Heart className="w-4.5 h-4.5 fill-rose-600" />
                  <span>{currentPost.likes} Likes</span>
                </button>
                <div className="flex items-center space-x-1.5 text-xs font-semibold text-steel-600 bg-steel-50 border border-steel-200 px-4 py-2 rounded-xl">
                  <MessageSquare className="w-4.5 h-4.5 text-steel-400" />
                  <span>{currentPost.comments.length} Comments</span>
                </div>
              </div>
            </div>

            {/* COMMENTS LIST & SUBMISSION */}
            <div className="space-y-8 pt-4">
              <h3 className="font-display font-bold text-lg text-steel-900 flex items-center space-x-2">
                <span>{t("Discussion & Queries")}</span>
                <span className="bg-steel-100 text-steel-600 text-xs px-2.5 py-0.5 rounded-full font-sans">
                  {currentPost.comments.length}
                </span>
              </h3>

              {/* Individual comment */}
              <div className="space-y-4">
                {currentPost.comments.map((comment) => (
                  <div
                    key={comment.id}
                    className="bg-steel-50/50 border border-steel-200/60 p-5 rounded-2xl space-y-2 text-sm"
                  >
                    <div className="flex justify-between items-center text-xs">
                      <div className="font-bold text-steel-900 flex items-center space-x-1.5">
                        <span>{comment.authorName}</span>
                        {comment.authorCompany && (
                          <span className="text-brand-600 font-normal">
                            ({comment.authorCompany})
                          </span>
                        )}
                      </div>
                      <span className="text-steel-400 font-semibold">{comment.date}</span>
                    </div>
                    <p className="text-steel-700 leading-relaxed font-normal">{comment.content}</p>
                  </div>
                ))}

                {currentPost.comments.length === 0 && (
                  <p className="text-steel-400 text-sm font-normal py-2 italic text-center">
                    {t("No comments yet. Be the first to start the engineering conversation below!")}
                  </p>
                )}
              </div>

              {/* Add Comment Form */}
              <div className="bg-steel-50 border border-steel-200 rounded-2xl p-6 space-y-4">
                <h4 className="font-display font-bold text-sm text-steel-800 uppercase tracking-wider flex items-center space-x-1.5">
                  <CornerDownRight className="w-4 h-4 text-brand-600" />
                  <span>{t("Leave an Inquiry or Comment")}</span>
                </h4>

                <form onSubmit={handleCommentSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <input
                        type="text"
                        required
                        placeholder={t("Your Name *")}
                        value={commentName}
                        onChange={(e) => setCommentName(e.target.value)}
                        className="w-full bg-white border border-steel-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none text-steel-800 focus:border-brand-500"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <input
                        type="text"
                        placeholder={t("Company Name (Optional)")}
                        value={commentCompany}
                        onChange={(e) => setCommentCompany(e.target.value)}
                        className="w-full bg-white border border-steel-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none text-steel-800 focus:border-brand-500"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <textarea
                      required
                      placeholder={t("Write your professional comment, crop question, or machine feedback...")}
                      rows={3}
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      className="w-full bg-white border border-steel-200 rounded-xl p-3.5 text-xs focus:outline-none text-steel-800 focus:border-brand-500"
                    ></textarea>
                  </div>

                  {commentSuccess ? (
                    <div className="bg-brand-50 text-brand-800 border border-brand-200 rounded-xl p-3 text-center text-xs font-semibold animate-pulse flex items-center justify-center space-x-1">
                      <Check className="w-4 h-4 text-brand-600" />
                      <span>{t("Comment submitted successfully!")}</span>
                    </div>
                  ) : (
                    <button
                      type="submit"
                      className="bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-md shadow-brand-600/10 active:scale-95 transition-all cursor-pointer flex items-center space-x-1.5"
                    >
                      <span>{t("Post Comment")}</span>
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  )}
                </form>
              </div>

            </div>

          </div>
        </section>
      )}

      {/* 3. BLOG DIRECTORY & CARDS (LIST VIEW) */}
      {!currentPost && (
        <section id="blog-directory" className="w-full max-w-[1400px] mx-auto px-6">
          
          {/* Search, Filter Bar */}
          <div className="bg-white border border-steel-200 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-steel-400 w-5 h-5" />
              <input
                type="text"
                placeholder={t("Search blog titles, tags, or authors...")}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-steel-50 border border-steel-200 rounded-xl pl-11 pr-4 py-3 text-sm placeholder-steel-400 focus:outline-none focus:border-brand-500 text-steel-800"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'all', label: 'All Categories' },
                { id: 'Technology', label: 'Technology' },
                { id: 'Engineering', label: 'Engineering' },
                { id: 'Horticulture', label: 'Horticulture' },
                { id: 'Industry Insights', label: 'Industry Insights' }
              ].map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id as any)}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                    selectedCategory === cat.id
                      ? 'bg-brand-600 text-white shadow-sm'
                      : 'bg-steel-50 text-steel-600 hover:bg-steel-100 border border-steel-200/50'
                  }`}
                >
                  {t(cat.label)}
                </button>
              ))}
            </div>
          </div>

          {/* Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-10">
            {filteredPosts.map((post) => {
              const postIdx = posts.indexOf(post);
              return (
                <div
                  key={post.id}
                  id={`blog-card-${post.id}`}
                  className="bg-white border border-steel-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-md hover:border-brand-500/20 transition-all duration-200 flex flex-col justify-between group"
                >
                  <div>
                    <div className="relative overflow-hidden h-56 bg-steel-100">
                      <img
                        src={post.imageUrl}
                        alt={`${post.title} - ${siteSettings?.brandName || "Dhiman"} ${siteSettings?.tagline || "Agro Tech"} Ambala Agricultural Sieve & Sizing Blog`}
                        className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-300"
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        data-cms-path={`blogPosts.${postIdx}.imageUrl`}
                        data-cms-type="image"
                        data-cms-label={`Blog ${postIdx + 1} Image`}
                      />
                      <div 
                        className="absolute top-3 left-3 bg-brand-600 text-white text-[10px] font-bold px-2.5 py-1 rounded-md uppercase tracking-wider"
                        data-cms-path={`blogPosts.${postIdx}.category`}
                        data-cms-label={`Blog ${postIdx + 1} Category`}
                      >
                        {t(post.category)}
                      </div>
                    </div>

                    <div className="p-6 space-y-3">
                      <div className="flex items-center space-x-3 text-xs text-steel-400 font-medium">
                        <span className="flex items-center space-x-1">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>{post.date}</span>
                        </span>
                        <span>•</span>
                        <span className="flex items-center space-x-1">
                          <Clock className="w-3.5 h-3.5" />
                          <span>{post.readTime}</span>
                        </span>
                      </div>

                      <h3 
                        className="font-display font-bold text-lg sm:text-xl text-steel-900 group-hover:text-brand-700 transition-colors leading-snug"
                        data-cms-path={`blogPosts.${postIdx}.title`}
                        data-cms-label={`Blog ${postIdx + 1} Title`}
                      >
                        {post.title}
                      </h3>
                      
                      <p 
                        className="text-xs sm:text-sm text-steel-500 font-normal leading-relaxed line-clamp-3"
                        data-cms-path={`blogPosts.${postIdx}.excerpt`}
                        data-cms-type="textarea"
                        data-cms-label={`Blog ${postIdx + 1} Excerpt`}
                      >
                        {post.excerpt}
                      </p>
                    </div>
                  </div>

                  <div className="px-6 pb-6 pt-3 border-t border-steel-100 flex items-center justify-between">
                    <button
                      onClick={() => handleOpenPost(post)}
                      className="text-brand-600 hover:text-brand-700 text-xs font-bold flex items-center space-x-1 hover:translate-x-0.5 transition-all cursor-pointer"
                    >
                      <span>{t("Read Article")}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    <div className="flex items-center space-x-3 text-xs text-steel-400 font-medium">
                      <span className="flex items-center space-x-1">
                        <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
                        <span>{post.likes}</span>
                      </span>
                      <span className="flex items-center space-x-1">
                        <MessageSquare className="w-3.5 h-3.5 text-steel-400" />
                        <span>{post.comments.length}</span>
                      </span>
                    </div>
                  </div>

                </div>
              );
            })}

            {filteredPosts.length === 0 && (
              <div className="col-span-full bg-white border border-steel-200 rounded-2xl p-12 text-center space-y-4">
                <Search className="w-12 h-12 text-steel-300 mx-auto" />
                <h3 className="font-display font-bold text-lg text-steel-800">{t("No blog posts found")}</h3>
                <p className="text-steel-500 text-sm max-w-md mx-auto font-normal">
                  {t("No articles matched your search query. Try clearing your search keyword.")}
                </p>
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('all');
                  }}
                  className="bg-brand-600 text-white font-bold text-xs px-4 py-2 rounded-lg"
                >
                  {t("Clear Filters")}
                </button>
              </div>
            )}
          </div>

        </section>
      )}

    </div>
  );
}
