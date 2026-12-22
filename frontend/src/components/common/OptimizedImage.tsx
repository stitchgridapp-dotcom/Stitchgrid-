"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import {
  IMAGE_PRESETS,
  isOptimizableImageSrc,
  resolveOptimizedSrc,
  type ImagePresetKey,
} from "@/utils/imageOptimization";

export interface OptimizedImageProps {
  src?: string | null;
  alt: string;
  preset?: ImagePresetKey;
  width?: number;
  height?: number;
  fill?: boolean;
  sizes?: string;
  quality?: number;
  priority?: boolean;
  className?: string;
  style?: React.CSSProperties;
  fallbackSrc?: string;
  fallbackIcon?: string;
  unoptimized?: boolean;
  onClick?: React.MouseEventHandler<HTMLElement>;
}

export function OptimizedImage({
  src,
  alt,
  preset = "productCard",
  width,
  height,
  fill = false,
  sizes,
  quality,
  priority = false,
  className = "",
  style,
  fallbackSrc,
  fallbackIcon = "image",
  unoptimized = false,
  onClick,
}: OptimizedImageProps) {
  const resolved = resolveOptimizedSrc(src);
  const [failed, setFailed] = useState(false);
  const [usingFallback, setUsingFallback] = useState(false);

  useEffect(() => {
    setFailed(false);
    setUsingFallback(false);
  }, [resolved]);

  const activeSrc = usingFallback && fallbackSrc ? resolveOptimizedSrc(fallbackSrc) : resolved;
  const presetCfg = IMAGE_PRESETS[preset];
  const targetWidth = width || presetCfg.width;
  const targetHeight = height || presetCfg.height;
  const targetSizes = sizes || presetCfg.sizes;
  const targetQuality = quality || presetCfg.quality;

  if (!activeSrc || failed) {
    return (
      <div
        className={`flex items-center justify-center bg-[#F6EFE4] text-[#9A8A76] ${className}`}
        style={style}
        aria-label={alt}
        onClick={onClick}
      >
        <span className="material-symbols-outlined text-[24px]">{fallbackIcon}</span>
      </div>
    );
  }

  const handleError = () => {
    if (!usingFallback && fallbackSrc) {
      setUsingFallback(true);
    } else {
      setFailed(true);
    }
  };

  const canOptimize = !unoptimized && isOptimizableImageSrc(activeSrc);

  if (canOptimize) {
    if (fill) {
      return (
        <Image
          src={activeSrc}
          alt={alt}
          fill
          sizes={targetSizes}
          quality={targetQuality}
          priority={priority}
          loading={priority ? undefined : "lazy"}
          className={className}
          style={style}
          onError={handleError}
          onClick={onClick as React.MouseEventHandler<HTMLImageElement> | undefined}
        />
      );
    }

    return (
      <Image
        src={activeSrc}
        alt={alt}
        width={targetWidth}
        height={targetHeight}
        sizes={targetSizes}
        quality={targetQuality}
        priority={priority}
        loading={priority ? undefined : "lazy"}
        className={className}
        style={style}
        onError={handleError}
        onClick={onClick as React.MouseEventHandler<HTMLImageElement> | undefined}
      />
    );
  }

  return (
    <img
      src={activeSrc}
      alt={alt}
      width={fill ? undefined : width}
      height={fill ? undefined : height}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={priority ? "high" : "auto"}
      className={className}
      style={fill ? { width: "100%", height: "100%", ...style } : style}
      onError={handleError}
      onClick={onClick as React.MouseEventHandler<HTMLImageElement> | undefined}
    />
  );
}
