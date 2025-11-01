'use client';

import { useState } from 'react';
import { t, Locale } from '@/lib/i18n';
import Button from './Button';

interface ShareButtonsProps {
  districtName: string;
  stateCode: string;
  districtCode: string;
  locale: Locale;
  shareUrl?: string;
}

export default function ShareButtons({
  districtName,
  stateCode,
  districtCode,
  locale,
  shareUrl,
}: ShareButtonsProps) {
  const [copied, setCopied] = useState(false);
  const [generatingImage, setGeneratingImage] = useState(false);

  const getCurrentUrl = () => {
    if (typeof window === 'undefined') return '';
    return shareUrl || `${window.location.origin}/dashboard/${stateCode}/${districtCode}`;
  };

  const currentUrl = getCurrentUrl();

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(currentUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy:', error);
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = currentUrl;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleWhatsAppShare = () => {
    const message = locale === 'hi'
      ? `${districtName} का MGNREGA डैशबोर्ड देखें:\n${currentUrl}`
      : `View ${districtName} MGNREGA Dashboard:\n${currentUrl}`;
    
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
  };

  const handleGenerateImage = async () => {
    if (typeof window === 'undefined') return;
    
    setGeneratingImage(true);
    try {
      // Dynamic import - html-to-image exports named functions directly
      const { toPng } = await import('html-to-image');
      
      // Check if toPng exists
      if (!toPng || typeof toPng !== 'function') {
        console.error('html-to-image import failed. Available exports:', Object.keys(await import('html-to-image')));
        throw new Error('html-to-image library not loaded correctly. toPng function not found.');
      }
      const dashboardTop = document.getElementById('dashboard-top-section');
      const metricsSection = document.getElementById('dashboard-metrics-section');
      
      if (!dashboardTop) {
        alert(locale === 'hi' ? 'डैशबोर्ड सेक्शन नहीं मिला' : 'Dashboard section not found');
        setGeneratingImage(false);
        return;
      }

      // Create a container that includes both header and metrics
      const container = document.createElement('div');
      container.style.position = 'absolute';
      container.style.left = '-9999px';
      container.style.top = '0';
      container.style.width = '1200px';
      container.style.padding = '40px';
      container.style.backgroundColor = '#ffffff';
      container.style.fontFamily = 'system-ui, -apple-system, sans-serif';
      
      // Deep clone to preserve all styles
      const clonedTop = dashboardTop.cloneNode(true) as HTMLElement;
      container.appendChild(clonedTop);
      
      if (metricsSection) {
        const clonedMetrics = metricsSection.cloneNode(true) as HTMLElement;
        container.appendChild(clonedMetrics);
      }
      
      document.body.appendChild(container);

      // Wait a bit for styles to apply
      await new Promise(resolve => setTimeout(resolve, 100));

      const dataUrl = await toPng(container, {
        quality: 1,
        pixelRatio: 2,
        backgroundColor: '#ffffff',
        cacheBust: true,
        style: {
          transform: 'scale(1)',
          transformOrigin: 'top left',
        },
      });

      document.body.removeChild(container);

      // Check if Cloudinary is configured
      const cloudinaryCloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
      const cloudinaryUploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

      if (cloudinaryCloudName && cloudinaryUploadPreset) {
        // Upload to Cloudinary
        try {
          const formData = new FormData();
          const blob = await fetch(dataUrl).then(r => r.blob());
          formData.append('file', blob);
          formData.append('upload_preset', cloudinaryUploadPreset);
          formData.append('folder', 'dashboard-shares');

          const uploadResponse = await fetch(
            `https://api.cloudinary.com/v1_1/${cloudinaryCloudName}/image/upload`,
            {
              method: 'POST',
              body: formData,
            }
          );

          if (uploadResponse.ok) {
            const result = await uploadResponse.json();
            // Copy CDN URL to clipboard
            await navigator.clipboard.writeText(result.secure_url);
            alert(locale === 'hi' 
              ? 'छवि Cloudinary पर अपलोड की गई और URL कॉपी किया गया'
              : 'Image uploaded to Cloudinary and URL copied'
            );
          } else {
            throw new Error('Upload failed');
          }
        } catch (uploadError) {
          console.error('Cloudinary upload failed:', uploadError);
          // Fallback to download
          downloadImage(dataUrl);
        }
      } else {
        // Download locally
        downloadImage(dataUrl);
      }
    } catch (error: any) {
      console.error('Image generation failed:', error);
      
      // More helpful error message
      const errorMessage = error?.message || 'Unknown error';
      alert(locale === 'hi' 
        ? `छवि बनाने में त्रुटि: ${errorMessage}`
        : `Failed to generate image: ${errorMessage}`
      );
    } finally {
      setGeneratingImage(false);
    }
  };

  const downloadImage = (dataUrl: string) => {
    const link = document.createElement('a');
    link.download = `${districtName.replace(/\s+/g, '_')}_dashboard.png`;
    link.href = dataUrl;
    link.click();
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        onClick={handleCopyLink}
        variant="outline"
        size="sm"
        className="min-h-[44px]"
        aria-label={copied ? (locale === 'hi' ? 'कॉपी किया गया' : 'Copied') : (locale === 'hi' ? 'लिंक कॉपी करें' : 'Copy Link')}
      >
        {copied ? (
          <>
            <span className="mr-2" aria-hidden="true">✓</span>
            {locale === 'hi' ? 'कॉपी किया गया' : 'Copied!'}
          </>
        ) : (
          <>
            <span className="mr-2" aria-hidden="true">📋</span>
            {locale === 'hi' ? 'लिंक कॉपी करें' : 'Copy Link'}
          </>
        )}
      </Button>

      <Button
        onClick={handleWhatsAppShare}
        variant="outline"
        size="sm"
        className="min-h-[44px] bg-green-50 hover:bg-green-100 border-green-300 text-green-700"
        aria-label={locale === 'hi' ? 'WhatsApp पर साझा करें' : 'Share on WhatsApp'}
      >
        <span className="mr-2" aria-hidden="true">💬</span>
        WhatsApp
      </Button>

      {/* <Button
        onClick={handleGenerateImage}
        variant="outline"
        size="sm"
        className="min-h-[44px]"
        disabled={generatingImage}
        aria-label={locale === 'hi' ? 'छवि बनाएं' : 'Generate Image'}
      >
        {generatingImage ? (
          <>
            <span className="mr-2 animate-spin" aria-hidden="true">⏳</span>
            {locale === 'hi' ? 'बना रहा है...' : 'Generating...'}
          </>
        ) : (
          <>
            <span className="mr-2" aria-hidden="true">📸</span>
            {locale === 'hi' ? 'छवि बनाएं' : 'Generate Image'}
          </>
        )}
      </Button> */}
    </div>
  );
}

