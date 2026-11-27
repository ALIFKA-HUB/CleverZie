export interface CommitteeMember {
  role: string;
  name: string;
}

export interface SiteSettings {
  id: number;
  class_name: string;
  edition_label: string;
  tagline: string;
  homeroom_teacher: string;
  hero_image_url: string | null;
  hero_image_path: string | null;
  instagram_url: string | null;
  core_committee_json: CommitteeMember[];
  is_confess_open: boolean;
  updated_at: string;
}

export interface StudentSocialLinks {
  instagram?: string;
  tiktok?: string;
  github?: string;
  linkedin?: string;
  x?: string;
  website?: string;
}

export interface Student {
  id: string;
  absent_number: number;
  full_name: string;
  nickname: string;
  birth_date: string | null;
  role_title: string | null;
  quote: string | null;
  formal_photo_url: string | null;
  formal_photo_path: string | null;
  candid_photo_url: string | null;
  candid_photo_path: string | null;
  social_links_json: StudentSocialLinks;
  created_at: string;
  updated_at: string;
}

export type AlbumCategory = 'resmi' | 'acara' | 'random' | 'aib';

export interface Album {
  id: string;
  slug: string;
  title: string;
  category: AlbumCategory;
  event_date: string;
  description: string | null;
  cover_photo_url: string | null;
  cover_photo_path: string | null;
  created_at: string;
  updated_at: string;
  photo_count?: number;
}

export interface Photo {
  id: string;
  album_id: string;
  image_url: string;
  storage_path: string;
  caption: string | null;
  width: number | null;
  height: number | null;
  created_at: string;
}

export interface PublicConfess {
  id: string;
  to_name: string;
  message: string;
  is_burn: boolean;
  expires_at: string | null;
  created_at: string;
  reply_count?: number;
}

export interface Reply {
  id: string;
  confess_id: string;
  message: string;
  is_op: boolean;
  created_at: string;
}
