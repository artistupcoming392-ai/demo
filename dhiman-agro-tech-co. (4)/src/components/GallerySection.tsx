import { useState } from 'react';
import { initialProducts } from '../data/blogData';
import { Eye, Image, Box, Factory, Play, ShieldCheck, X } from 'lucide-react';

interface GallerySectionProps {
  galleryItems: {
    title: string;
    category: string;
    imageUrl: string;
    desc: string;
  }[];
  siteSettings?: any;
}

export default function GallerySection({ galleryItems, siteSettings }: GallerySectionProps) {
  const [activeFilter, setActiveFilter] = useState<'all' | 'machinery' | 'facility' | 'deployments'>('all');
  const [isPlayModalOpen, setIsPlayModalOpen] = useState(false);

  const filteredItems = galleryItems.filter(item => {
    return activeFilter === 'all' || item.category === activeFilter;
  });

  const videoCoverUrl = siteSettings?.galleryVideoCoverUrl || "/src/assets/images/dhiman_agro_hero_1783438096693.jpg";
  const videoUrl = siteSettings?.galleryVideoUrl || "https://www.w3schools.com/html/mov_bbb.mp4";

  const isYouTube = videoUrl.includes('youtube.com') || videoUrl.includes('youtu.be') || videoUrl.includes('embed');
  const getYouTubeEmbedUrl = (url: string) => {
    let videoId = '';
    if (url.includes('youtube.com/embed/')) {
      return url;
    }
    if (url.includes('youtube.com/watch?v=')) {
      videoId = url.split('v=')[1]?.split('&')[0] || '';
    } else if (url.includes('youtu.be/')) {
      videoId = url.split('youtu.be/')[1]?.split('?')[0] || '';
    }
    return videoId ? `https://www.youtube.com/embed/${videoId}?autoplay=1` : url;
  };

  return (
    <div id="gallery-section" className="space-y-16 pb-16 pt-32 w-full max-w-[1400px] mx-auto px-6">
      
      {/* Header block */}
      <div className="text-center space-y-4">
        <span className="text-xs font-bold tracking-widest uppercase text-brand-600 bg-brand-50 px-3 py-1 rounded-full">
          Visual Tour
        </span>
        <h1 className="font-display font-bold text-3xl sm:text-4xl text-steel-900 tracking-tight">
          Machinery & Facility Gallery
        </h1>
        <p className="text-steel-600 max-w-2xl mx-auto text-sm sm:text-base font-normal">
          A collection of our high-quality agricultural grading systems, our modern manufacturing facilities in Ambala, and real-world plant deployments.
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-center gap-2 border-b border-steel-200 pb-6">
        {[
          { id: 'all', label: 'All Photos & Media', icon: Image },
          { id: 'machinery', label: 'Machinery Catalog', icon: Box },
          { id: 'facility', label: 'Manufacturing Plant', icon: Factory },
          { id: 'deployments', label: 'Client Installations', icon: ShieldCheck }
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveFilter(tab.id as any)}
              className={`px-4.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center space-x-1.5 cursor-pointer ${
                activeFilter === tab.id
                  ? 'bg-brand-600 text-white shadow-md'
                  : 'bg-steel-50 text-steel-600 hover:bg-steel-100 hover:text-brand-600'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Gallery Photo Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
        {filteredItems.map((item, idx) => (
          <div
            key={idx}
            id={`gallery-item-${idx}`}
            className="bg-white border border-steel-200/80 rounded-2xl overflow-hidden shadow-sm group hover:shadow-md hover:border-brand-500/25 transition-all duration-200 flex flex-col justify-between"
          >
            {/* Visual Container */}
            <div className="relative h-[220px] bg-steel-100 overflow-hidden">
              <img
                src={item.imageUrl}
                alt={`${item.title || 'Gallery Image'} - Post-Harvest Machinery Plant in Ambala | Dhiman Agro Tech`}
                className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-500"
                referrerPolicy="no-referrer"
                loading="lazy"
              />
              {/* Blur Overlay with Icon on Hover */}
              <div className="absolute inset-0 bg-steel-950/40 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center">
                <div className="w-10 h-10 rounded-full bg-white text-brand-600 flex items-center justify-center shadow-md transform translate-y-3 group-hover:translate-y-0 transition-all duration-300">
                  <Eye className="w-5 h-5" />
                </div>
              </div>

              {/* Tag indicator */}
              <span className="absolute bottom-3.5 left-3.5 bg-white/90 backdrop-blur-sm border border-steel-200 text-steel-700 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md">
                {item.category}
              </span>
            </div>

            {/* Content Row */}
            <div className="p-5 space-y-1">
              <h3 className="font-bold text-sm sm:text-base text-steel-900 font-display truncate">
                {item.title}
              </h3>
              <p className="text-xs text-steel-500 leading-relaxed font-normal">
                {item.desc}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Embedded Video Showcase Card */}
      <section id="facility-video" className="bg-steel-900 text-white rounded-3xl p-8 sm:p-10 relative overflow-hidden shadow-lg">
        <div className="absolute top-0 right-0 w-80 h-80 bg-brand-600/10 rounded-full blur-3xl"></div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
          
          <div className="lg:col-span-7 space-y-4">
            <span className="text-[10px] font-bold tracking-widest text-brand-400 uppercase">
              Operational Showcase Video
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold font-display tracking-tight leading-tight">
              Watch Our Machine Execution Loops
            </h2>
            <p className="text-steel-300 text-xs sm:text-sm leading-relaxed font-light">
              See our Seed Grading Machine, multi-fan Gravity Separator, and Apple grader operate under high-capacity loads. Understand how our counter-weight vibration systems remain incredibly quiet.
            </p>
          </div>

          <div className="lg:col-span-5 flex justify-center">
            {/* Visual Video Play Trigger Box */}
            <div 
              onClick={() => setIsPlayModalOpen(true)}
              className="relative w-full max-w-[320px] h-[180px] bg-steel-850 rounded-2xl border border-white/10 overflow-hidden group shadow-xl flex items-center justify-center cursor-pointer"
            >
              <img
                src={videoCoverUrl}
                alt="Ambala Manufacturing Plant Demonstration Video - Dhiman Agro Tech"
                className="absolute inset-0 w-full h-full object-cover opacity-50 group-hover:opacity-60 transition-opacity"
                referrerPolicy="no-referrer"
                loading="lazy"
              />
              <div className="relative z-10 w-14 h-14 rounded-full bg-brand-600 text-white flex items-center justify-center shadow-lg shadow-brand-600/30 group-hover:scale-110 group-hover:bg-brand-500 transition-all duration-200">
                <Play className="w-6 h-6 fill-white text-white ml-0.5" />
              </div>
              <span className="absolute bottom-3 right-3 bg-black/70 text-white font-mono text-[9px] font-bold px-2 py-0.5 rounded uppercase">
                PLAY VIDEO
              </span>
            </div>
          </div>

        </div>
      </section>

      {/* Video Modal Overlay */}
      {isPlayModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative bg-steel-950 w-full max-w-4xl aspect-video rounded-3xl overflow-hidden border border-white/10 shadow-2xl">
            {/* Close button */}
            <button
              onClick={() => setIsPlayModalOpen(false)}
              className="absolute top-4 right-4 z-[110] p-2 bg-black/50 hover:bg-black/80 text-white rounded-full transition-colors cursor-pointer border-0 outline-none"
            >
              <X className="w-5 h-5" />
            </button>
            
            {isYouTube ? (
              <iframe
                src={getYouTubeEmbedUrl(videoUrl)}
                title="Machinery Operational Video"
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            ) : (
              <video
                src={videoUrl}
                className="w-full h-full object-contain"
                controls
                autoPlay
              />
            )}
          </div>
        </div>
      )}

    </div>
  );
}
