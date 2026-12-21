import { ImageSourcePropType } from 'react-native';

export const PROMOTIONAL_BANNER_ASSETS = {
  'fabric-to-fashion': {
    video: require('../../assets/image/banners/fabric-to-fashion/fabric-to-fashion.mp4') as number,
    poster: { uri: "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/auth/welcome-fabrics.jpg" } as ImageSourcePropType,
  },
  'floating-products': [
    {
      label: 'Garments',
      image: { uri: "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/home/banners/floating-products/showcase-garments.jpg" } as ImageSourcePropType,
    },
    {
      label: 'Fabrics',
      image: { uri: "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/home/banners/floating-products/showcase-fabrics.jpg" } as ImageSourcePropType,
    },
    {
      label: 'Shirts',
      image: { uri: "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/home/banners/floating-products/showcase-shirts.jpg" } as ImageSourcePropType,
    },
    {
      label: 'Trims',
      image: { uri: "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/home/banners/floating-products/showcase-trims.jpg" } as ImageSourcePropType,
    },
  ],
  'new-collection': [
    { uri: "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/home/banners/new-collection/model-pink-overshirt.png" } as ImageSourcePropType,
    { uri: "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/home/banners/new-collection/model-puffer-jacket.png" } as ImageSourcePropType,
    { uri: "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/home/banners/new-collection/model-olive-overshirt.png" } as ImageSourcePropType,
    { uri: "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/home/banners/new-collection/model-knit-sweater.png" } as ImageSourcePropType,
  ],
  manufacturing: {
    video: require('../../assets/image/banners/manufacturing/sewing-machine.mp4') as number,
    poster: { uri: "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/home/banners/manufacturing/sewing-machine-stitching.jpg" } as ImageSourcePropType,
  },
  'trending-products': [
    [
      {
        label: 'Hoodies',
        image: { uri: "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/home/banners/trending-products/photo-garments.jpg" } as ImageSourcePropType,
      },
      {
        label: 'Denim',
        image: { uri: "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/home/banners/trending-products/photo-fabrics.jpg" } as ImageSourcePropType,
      },
    ],
    [
      {
        label: 'Zippers & Trims',
        image: { uri: "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/home/banners/trending-products/photo-trims.jpg" } as ImageSourcePropType,
      },
      {
        label: 'Woven Shirts',
        image: { uri: "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/home/banners/trending-products/photo-shirts.jpg" } as ImageSourcePropType,
      },
    ],
  ],
};
