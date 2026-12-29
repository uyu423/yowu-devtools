import React from 'react';
import { ImageOff, Upload } from 'lucide-react';
import { PEER_FOCUS_RING } from '@/components/ui/controlStyles';
import { cn } from '@/lib/utils';
import type { ImageMetadata, CropArea, Rotation } from '../types';

/** Smallest selection the handles can produce, in image pixels */
const MIN_CROP_SIZE = 50;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Moves the edges next to `handle`; the opposite edges stay where they are. */
function resizeCropArea(
  area: CropArea,
  handle: string,
  dx: number,
  dy: number,
  image: { width: number; height: number }
): CropArea {
  // A selection that is already smaller must not jump to the minimum
  const minWidth = Math.min(MIN_CROP_SIZE, area.width);
  const minHeight = Math.min(MIN_CROP_SIZE, area.height);
  let left = area.x;
  let top = area.y;
  let right = area.x + area.width;
  let bottom = area.y + area.height;

  if (handle.includes('w')) left = clamp(left + dx, 0, right - minWidth);
  if (handle.includes('e')) right = clamp(right + dx, left + minWidth, image.width);
  if (handle.includes('n')) top = clamp(top + dy, 0, bottom - minHeight);
  if (handle.includes('s')) bottom = clamp(bottom + dy, top + minHeight, image.height);

  return { x: left, y: top, width: right - left, height: bottom - top };
}

/** Like resizeCropArea, but the result always has the given ratio (width / height). */
function resizeCropAreaToRatio(
  area: CropArea,
  handle: string,
  dx: number,
  dy: number,
  image: { width: number; height: number },
  ratio: number
): CropArea {
  const isWest = handle.includes('w');
  const isNorth = handle.includes('n');
  const right = area.x + area.width;
  const bottom = area.y + area.height;

  // Space between the fixed corner and the image border
  const maxWidth = isWest ? right : image.width - area.x;
  const maxHeight = isNorth ? bottom : image.height - area.y;
  // Both sides reach the minimum, unless the selection is already smaller
  const minWidth = Math.min(
    Math.max(MIN_CROP_SIZE, MIN_CROP_SIZE * ratio),
    area.width,
    area.height * ratio
  );

  // The corner moves to the point of the diagonal that is closest to the pointer. Unlike
  // following only one axis, this does not depend on the steps the pointer moves in.
  const pointerWidth = area.width + (isWest ? -dx : dx);
  const pointerHeight = area.height + (isNorth ? -dy : dy);
  const closestHeight = (pointerWidth * ratio + pointerHeight) / (ratio * ratio + 1);

  const width = clamp(closestHeight * ratio, minWidth, Math.min(maxWidth, maxHeight * ratio));
  // Rounding must not push the area over the border
  const height = Math.min(width / ratio, maxHeight);
  return {
    x: isWest ? right - width : area.x,
    y: isNorth ? bottom - height : area.y,
    width,
    height,
  };
}

interface ImagePreviewProps {
  imageUrl: string | null;
  metadata: ImageMetadata | null;
  cropArea: CropArea | null;
  /** Width / height the handles keep; any shape is allowed without it */
  cropRatio?: number;
  rotation: Rotation;
  flipHorizontal: boolean;
  flipVertical: boolean;
  showCropOverlay: boolean;
  onFileSelect: (file: File) => void;
  onCropAreaChange?: (area: CropArea) => void;
  t: (key: string) => string;
}

export const ImagePreview: React.FC<ImagePreviewProps> = ({
  imageUrl,
  metadata,
  cropArea,
  cropRatio,
  rotation,
  flipHorizontal,
  flipVertical,
  showCropOverlay,
  onFileSelect,
  onCropAreaChange,
  t,
}) => {
  const imageRef = React.useRef<HTMLImageElement>(null);
  const [isDragging, setIsDragging] = React.useState(false);
  const [isDraggingCrop, setIsDraggingCrop] = React.useState(false);
  const [dragStart, setDragStart] = React.useState<{ x: number; y: number } | null>(null);
  const [resizeHandle, setResizeHandle] = React.useState<string | null>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
      onFileSelect(file);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelect(file);
    }
  };

  const handlePaste = React.useCallback((e: ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;

    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          onFileSelect(file);
          break;
        }
      }
    }
  }, [onFileSelect]);

  React.useEffect(() => {
    document.addEventListener('paste', handlePaste);
    return () => document.removeEventListener('paste', handlePaste);
  }, [handlePaste]);

  // Get transform style for rotation and flip
  const getTransformStyle = () => {
    const transforms: string[] = [];
    if (rotation !== 0) {
      transforms.push(`rotate(${rotation}deg)`);
    }
    if (flipHorizontal) {
      transforms.push('scaleX(-1)');
    }
    if (flipVertical) {
      transforms.push('scaleY(-1)');
    }
    return transforms.length > 0 ? transforms.join(' ') : undefined;
  };

  // Transform mouse delta based on rotation and flip
  // This converts screen-space mouse movement to image-space movement
  const transformDelta = React.useCallback((deltaX: number, deltaY: number): { dx: number; dy: number } => {
    let dx = deltaX;
    let dy = deltaY;

    // Apply rotation transformation (inverse rotation)
    // When image is rotated, we need to counter-rotate the mouse movement
    switch (rotation) {
      case 90:
        // Image rotated 90° CW: screen right = image down, screen down = image left
        [dx, dy] = [dy, -deltaX];
        break;
      case 180:
        // Image rotated 180°: screen right = image left, screen down = image up
        [dx, dy] = [-deltaX, -deltaY];
        break;
      case 270:
        // Image rotated 270° CW (90° CCW): screen right = image up, screen down = image right
        [dx, dy] = [-dy, deltaX];
        break;
      // 0° rotation: no change needed
    }

    // Apply flip transformations
    if (flipHorizontal) {
      dx = -dx;
    }
    if (flipVertical) {
      dy = -dy;
    }

    return { dx, dy };
  }, [rotation, flipHorizontal, flipVertical]);

  // Handle crop area mouse events
  const handleCropMouseDown = (e: React.MouseEvent, handle?: string) => {
    if (!showCropOverlay || !cropArea || !metadata) return;
    e.preventDefault();
    e.stopPropagation();

    setDragStart({ x: e.clientX, y: e.clientY });
    setIsDraggingCrop(true);
    setResizeHandle(handle || null);
  };

  const handleCropMouseMove = React.useCallback((e: MouseEvent) => {
    if (!isDraggingCrop || !dragStart || !imageRef.current || !metadata || !cropArea || !onCropAreaChange) return;

    // The size on screen has its sides swapped while the image lies on its side
    const rect = imageRef.current.getBoundingClientRect();
    const isSideways = rotation === 90 || rotation === 270;
    const scaleX = metadata.width / (isSideways ? rect.height : rect.width);
    const scaleY = metadata.height / (isSideways ? rect.width : rect.height);

    // Screen movement -> movement on the unrotated image -> image pixels
    const delta = transformDelta(e.clientX - dragStart.x, e.clientY - dragStart.y);
    const deltaX = delta.dx * scaleX;
    const deltaY = delta.dy * scaleY;

    // The handles are drawn inside the transformed image, so their names already
    // refer to the corners of the unrotated crop area.
    if (!resizeHandle) {
      onCropAreaChange({
        ...cropArea,
        x: clamp(cropArea.x + deltaX, 0, metadata.width - cropArea.width),
        y: clamp(cropArea.y + deltaY, 0, metadata.height - cropArea.height),
      });
    } else if (cropRatio) {
      onCropAreaChange(
        resizeCropAreaToRatio(cropArea, resizeHandle, deltaX, deltaY, metadata, cropRatio)
      );
    } else {
      onCropAreaChange(resizeCropArea(cropArea, resizeHandle, deltaX, deltaY, metadata));
    }
    setDragStart({ x: e.clientX, y: e.clientY });
  }, [isDraggingCrop, dragStart, metadata, cropArea, cropRatio, resizeHandle, rotation, onCropAreaChange, transformDelta]);

  const handleCropMouseUp = React.useCallback(() => {
    setIsDraggingCrop(false);
    setDragStart(null);
    setResizeHandle(null);
  }, []);

  React.useEffect(() => {
    if (isDraggingCrop) {
      document.addEventListener('mousemove', handleCropMouseMove);
      document.addEventListener('mouseup', handleCropMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleCropMouseMove);
        document.removeEventListener('mouseup', handleCropMouseUp);
      };
    }
  }, [isDraggingCrop, handleCropMouseMove, handleCropMouseUp]);

  // Calculate crop overlay position as percentage
  const getCropOverlayStyle = () => {
    if (!cropArea || !metadata) return {};
    
    return {
      left: `${(cropArea.x / metadata.width) * 100}%`,
      top: `${(cropArea.y / metadata.height) * 100}%`,
      width: `${(cropArea.width / metadata.width) * 100}%`,
      height: `${(cropArea.height / metadata.height) * 100}%`,
    };
  };

  // Calculate clip-path for dark overlay (exclude crop area)
  const getDarkOverlayClipPath = () => {
    if (!cropArea || !metadata) return undefined;
    
    const left = (cropArea.x / metadata.width) * 100;
    const top = (cropArea.y / metadata.height) * 100;
    const right = ((cropArea.x + cropArea.width) / metadata.width) * 100;
    const bottom = ((cropArea.y + cropArea.height) / metadata.height) * 100;
    
    // Create a polygon that covers everything EXCEPT the crop area
    // Using the "frame" technique: outer rectangle with inner cutout
    return `polygon(
      0% 0%, 100% 0%, 100% 100%, 0% 100%, 0% 0%,
      ${left}% ${top}%, ${left}% ${bottom}%, ${right}% ${bottom}%, ${right}% ${top}%, ${left}% ${top}%
    )`;
  };

  // Undo the transform for elements that should stay upright: the inverse of
  // "flip, then rotate" is "rotate back, then flip", and CSS applies the last function first
  const getCounterTransformStyle = () => {
    const transforms: string[] = [];
    if (flipHorizontal) {
      transforms.push('scaleX(-1)');
    }
    if (flipVertical) {
      transforms.push('scaleY(-1)');
    }
    if (rotation !== 0) {
      transforms.push(`rotate(${-rotation}deg)`);
    }
    return transforms.join(' ');
  };

  if (!imageUrl) {
    return (
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          'relative w-full h-64 md:h-96',
          'border-2 border-dashed rounded-lg transition-colors',
          isDragging
            ? 'border-accent bg-surface-selected'
            : 'border-control hover:bg-surface-hover'
        )}
      >
        <input
          type="file"
          accept="image/*"
          onChange={handleFileInputChange}
          className="peer sr-only"
          id="image-studio-file-input"
        />
        <label
          htmlFor="image-studio-file-input"
          className={cn(
            'flex size-full cursor-pointer flex-col items-center justify-center rounded-md px-4 text-center',
            PEER_FOCUS_RING
          )}
        >
          <Upload aria-hidden className="mb-4 size-12 text-muted" />
          <p className="mb-2 text-sm font-medium text-foreground">
            {t('tool.imageStudio.dropImageHere')}
          </p>
          <p className="text-xs text-muted">
            {t('tool.imageStudio.supportedFormats')}
          </p>
          <p className="mt-2 text-xs text-muted">
            {t('tool.imageStudio.pasteFromClipboard')}
          </p>
        </label>
      </div>
    );
  }

  return (
    <div
      className="relative w-full bg-gray-100 dark:bg-gray-800 rounded-lg overflow-hidden"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Hidden file input for replacing image */}
      <input
        type="file"
        accept="image/*"
        onChange={handleFileInputChange}
        className="peer sr-only"
        id="image-studio-replace-input"
      />

      {/* Replace image button */}
      <label
        htmlFor="image-studio-replace-input"
        className={cn(
          'absolute top-2 right-2 z-10 flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-black/60 hover:bg-black/80 text-white rounded-sm cursor-pointer transition-colors',
          PEER_FOCUS_RING
        )}
      >
        <Upload className="w-3.5 h-3.5" />
        {t('common.changeFile')}
      </label>

      {/* Metadata display */}
      {metadata && (
        <div className="absolute top-2 left-2 z-10 px-2 py-1 text-xs bg-black/60 text-white rounded-sm">
          {metadata.width} × {metadata.height} • {(metadata.fileSize / 1024).toFixed(1)} KB
        </div>
      )}

      {/* Image container with transforms */}
      <div className="flex items-center justify-center p-4 min-h-64 md:min-h-96">
        {/* Wrapper that applies transform to both image and crop overlay */}
        <div 
          className="relative max-w-full max-h-full"
          style={{ transform: getTransformStyle() }}
        >
          <img
            ref={imageRef}
            src={imageUrl}
            alt="Preview"
            className="max-w-full max-h-[60vh] object-contain block"
            onError={() => {
              // Handle broken image
            }}
          />

          {/* Crop overlay - now transforms with the image */}
          {showCropOverlay && cropArea && metadata && (
            <>
              {/* Darkened area outside crop (using clip-path to exclude crop area) */}
              <div 
                className="absolute inset-0 bg-black/50 pointer-events-none" 
                style={{ clipPath: getDarkOverlayClipPath() }}
              />
              
              {/* Crop selection area */}
              <div
                className="absolute border-2 border-white bg-transparent cursor-move"
                style={getCropOverlayStyle()}
                onMouseDown={(e) => handleCropMouseDown(e)}
              >
                {/* Grid lines */}
                <div className="absolute inset-0 pointer-events-none">
                  <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white/50" />
                  <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white/50" />
                  <div className="absolute top-1/3 left-0 right-0 h-px bg-white/50" />
                  <div className="absolute top-2/3 left-0 right-0 h-px bg-white/50" />
                </div>

                {/* Resize handles */}
                {['nw', 'ne', 'sw', 'se'].map((handle) => (
                  <div
                    key={handle}
                    className={cn(
                      'absolute w-4 h-4 bg-white border-2 border-blue-500 rounded-xs cursor-pointer',
                      handle === 'nw' && '-left-2 -top-2 cursor-nw-resize',
                      handle === 'ne' && '-right-2 -top-2 cursor-ne-resize',
                      handle === 'sw' && '-left-2 -bottom-2 cursor-sw-resize',
                      handle === 'se' && '-right-2 -bottom-2 cursor-se-resize'
                    )}
                    onMouseDown={(e) => handleCropMouseDown(e, handle)}
                  />
                ))}

                {/* Crop dimensions display - counter-rotated to stay upright */}
                <div 
                  className="absolute -bottom-6 left-1/2 px-2 py-0.5 text-xs bg-black/80 text-white rounded-sm whitespace-nowrap"
                  style={{ transform: `translateX(-50%) ${getCounterTransformStyle()}`.trim() }}
                >
                  {Math.round(cropArea.width)} × {Math.round(cropArea.height)}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* No image placeholder overlay (for drag) */}
      {isDragging && (
        <div className="absolute inset-0 flex items-center justify-center bg-blue-500/20 border-2 border-dashed border-blue-500 rounded-lg">
          <div className="text-center">
            <ImageOff className="w-12 h-12 mx-auto mb-2 text-blue-500" />
            <p className="text-sm font-medium text-blue-700 dark:text-blue-300">
              {t('tool.imageStudio.dropToReplace')}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

