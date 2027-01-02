import { z } from "zod";
import { OFFICIAL_MINISTRY_KEYS } from "@/lib/cms/ministries";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  ALLOWED_MATERIAL_MIME_TYPES,
} from "@/lib/r2/config";

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

const optionalUrlSchema = z
  .string()
  .trim()
  .url("Must be a valid URL starting with https:// or http://")
  .optional()
  .or(z.literal(""));

export const UPLOAD_VALIDATION_RULES = {
  maxRawFileBytes: 15_000_000,
  maxUploadBytes: 5_242_880,
  maxMaterialUploadBytes: 26_214_400, // 25 MB for Materials (PDF/Image)
  fileNameMax: 120,
  fileNameRegex: /^[a-zA-Z0-9._\-\s()]{1,120}$/,
  altTextMax: 160,
  altTextRegex: /^[^\x00-\x1F<>]{0,160}$/,
  acceptedExtensionsLabel: "JPG, PNG, WebP, or AVIF",
} as const;

export const TEAM_FORM_RULES = {
  name: {
    min: 2,
    max: 80,
    regex: /^[a-zA-Z0-9\s&.,'()-]+$/,
  },
  displayOrder: {
    min: 1,
    max: 999,
  },
  coordinatorName: {
    min: 2,
    max: 80,
    regex: /^[a-zA-Z\s.'()-]+$/,
  },
  coordinatorPhone: {
    min: 7,
    max: 20,
    regex: /^\+?[0-9][0-9\s\-()]{5,18}[0-9]$/,
  },
  description: {
    min: 10,
    max: 600,
  },
} as const;

export const PresignMediaSchema = z.object({
  fileName: z
    .string()
    .trim()
    .min(1, "File name is required.")
    .max(
      UPLOAD_VALIDATION_RULES.fileNameMax,
      `File name must be ${UPLOAD_VALIDATION_RULES.fileNameMax} characters or fewer.`
    )
    .regex(
      UPLOAD_VALIDATION_RULES.fileNameRegex,
      "File name may only contain letters, numbers, spaces, dots, underscores, hyphens, and parentheses."
    ),
  mimeType: z.enum(ALLOWED_MATERIAL_MIME_TYPES, {
    message:
      "Unsupported file type. Upload a JPG, PNG, WebP, AVIF image, or PDF.",
  }),
  sizeBytes: z
    .number()
    .int()
    .positive("File cannot be empty.")
    .max(
      UPLOAD_VALIDATION_RULES.maxMaterialUploadBytes,
      "File exceeds the 25 MB upload limit."
    ),
  module: z.enum(["teams", "activities", "gallery", "materials", "general"]),
}).superRefine((val, ctx) => {
  if (val.module !== "materials") {
    if (!(ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(val.mimeType)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["mimeType"],
        message:
          "Unsupported file type. Upload a JPG, PNG, WebP, or AVIF photo.",
      });
    }
    if (val.sizeBytes > UPLOAD_VALIDATION_RULES.maxUploadBytes) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["sizeBytes"],
        message: "Image exceeds the 5 MB upload limit.",
      });
    }
  }
});

export const ConfirmMediaSchema = z.object({
  r2Key: z.string().trim().min(5).max(300),
  publicUrl: z.string().trim().url(),
  fileName: z
    .string()
    .trim()
    .min(1, "File name is required.")
    .max(UPLOAD_VALIDATION_RULES.fileNameMax)
    .regex(
      UPLOAD_VALIDATION_RULES.fileNameRegex,
      "Invalid file name characters."
    ),
  mimeType: z.enum(ALLOWED_MATERIAL_MIME_TYPES, {
    message: "Unsupported file format.",
  }),
  sizeBytes: z
    .number()
    .int()
    .positive()
    .max(
      UPLOAD_VALIDATION_RULES.maxMaterialUploadBytes,
      "File exceeds the 25 MB upload limit."
    ),
  width: z.number().int().positive().nullable().optional(),
  height: z.number().int().positive().nullable().optional(),
  altText: z
    .string()
    .trim()
    .max(
      UPLOAD_VALIDATION_RULES.altTextMax,
      `Alt text must be ${UPLOAD_VALIDATION_RULES.altTextMax} characters or fewer.`
    )
    .regex(
      UPLOAD_VALIDATION_RULES.altTextRegex,
      "Alt text contains unsupported characters."
    )
    .default(""),
  module: z.enum(["teams", "activities", "gallery", "general"]),
});

export const TeamUpsertSchema = z
  .object({
    id: z.string().uuid().optional(),
    name: z
      .string()
      .trim()
      .min(
        TEAM_FORM_RULES.name.min,
        `Team name must be at least ${TEAM_FORM_RULES.name.min} characters.`
      )
      .max(
        TEAM_FORM_RULES.name.max,
        `Team name must be ${TEAM_FORM_RULES.name.max} characters or fewer.`
      )
      .regex(
        TEAM_FORM_RULES.name.regex,
        "Team name may only use letters, numbers, spaces, and & . , ' - ( )."
      ),
    slug: z.string().trim().min(2).max(100).optional(),
    display_order: z.coerce
      .number()
      .int()
      .min(TEAM_FORM_RULES.displayOrder.min)
      .max(TEAM_FORM_RULES.displayOrder.max),
    team_type: z.enum(["council", "ministry", "other"]),
    official_ministry: z.enum(OFFICIAL_MINISTRY_KEYS).nullable().optional(),
    custom_type_label: z.string().trim().max(80).optional().nullable(),
    description: z
      .string()
      .trim()
      .min(
        TEAM_FORM_RULES.description.min,
        `Description must be at least ${TEAM_FORM_RULES.description.min} characters.`
      )
      .max(
        TEAM_FORM_RULES.description.max,
        `Description must be ${TEAM_FORM_RULES.description.max} characters or fewer.`
      ),
    coordinator_name: z
      .string()
      .trim()
      .min(
        TEAM_FORM_RULES.coordinatorName.min,
        `Coordinator name must be at least ${TEAM_FORM_RULES.coordinatorName.min} characters.`
      )
      .max(
        TEAM_FORM_RULES.coordinatorName.max,
        `Coordinator name must be ${TEAM_FORM_RULES.coordinatorName.max} characters or fewer.`
      )
      .regex(
        TEAM_FORM_RULES.coordinatorName.regex,
        "Coordinator name may only use letters, spaces, and basic punctuation (. ' - ( ))."
      ),
    coordinator_phone: z
      .string()
      .trim()
      .min(
        TEAM_FORM_RULES.coordinatorPhone.min,
        "Coordinator phone number must be at least 7 digits."
      )
      .max(
        TEAM_FORM_RULES.coordinatorPhone.max,
        `Coordinator phone number must be ${TEAM_FORM_RULES.coordinatorPhone.max} characters or fewer.`
      )
      .regex(
        TEAM_FORM_RULES.coordinatorPhone.regex,
        "Enter a valid phone number (digits, spaces, +, -, parentheses)."
      ),
    coordinator_image_id: z.string().uuid().nullable().optional(),
    tint_class: z
      .enum([
        "glass-tint-1",
        "glass-tint-2",
        "glass-tint-4",
        "glass-tint-5",
      ])
      .nullable()
      .optional()
      .transform((val) => val ?? "glass-tint-1"),
    is_active: z.boolean().default(true),
  })
  .superRefine((val, ctx) => {
    if (!val.id && val.team_type !== "ministry") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["team_type"],
        message: "Only Ministry Team can be selected when creating a new team.",
      });
    }
    if (val.team_type === "ministry" && !val.official_ministry) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["official_ministry"],
        message: "Select an official ministry from the approved list.",
      });
    }
    if (val.team_type === "other" && !val.custom_type_label?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["custom_type_label"],
        message: "Please specify the custom team type.",
      });
    }
  });

export const GatheringUpsertSchema = z
  .object({
    id: z.string().uuid().optional(),
    title: z
      .string()
      .trim()
      .min(2, "Title must be at least 2 characters.")
      .max(180, "Title cannot exceed 180 characters."),
    recurrence_type: z.enum(["recurring", "dedicated"]),
    day_of_week: z.coerce.number().int().min(0).max(6).nullable().optional(),
    specific_date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format")
      .nullable()
      .optional()
      .or(z.literal("")),
    from_time: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, "Invalid start time"),
    to_time: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, "Invalid end time"),
    location_name: z
      .string()
      .trim()
      .min(2, "Location name must be at least 2 characters.")
      .max(160, "Location name cannot exceed 160 characters."),
    directions_query: z.string().trim().max(240).nullable().optional(),
    team_id: z.string().uuid().nullable().optional().or(z.literal("")),
    group_id: z.string().uuid().nullable().optional().or(z.literal("")),
    conducted_by: z
      .string()
      .trim()
      .min(2, "Conducted by must be at least 2 characters.")
      .max(140, "Conducted by cannot exceed 140 characters."),
    contact_person_name: z
      .string()
      .trim()
      .min(2, "Contact person name must be at least 2 characters.")
      .max(120, "Contact person name cannot exceed 120 characters."),
    contact_phone: z
      .string()
      .trim()
      .min(7, "Contact phone must be at least 7 characters.")
      .max(32, "Contact phone cannot exceed 32 characters.")
      .regex(
        /^[+\d\s\-()]{7,32}$/,
        "Enter a valid phone number (digits, +, spaces, hyphens, or parentheses)."
      )
      .refine(
        (val) => val.replace(/\D/g, "").length >= 7,
        "Contact phone must contain at least 7 digits."
      ),
    special_note: z
      .string()
      .trim()
      .max(300, "Special note cannot exceed 300 characters.")
      .nullable()
      .optional(),
    cancelled_note: z
      .string()
      .trim()
      .max(300, "Cancelled note cannot exceed 300 characters.")
      .nullable()
      .optional(),
    is_featured: z.boolean().default(false),
    is_published: z.boolean().default(true),
  })
  .superRefine((val, ctx) => {
    if (val.recurrence_type === "recurring") {
      if (val.day_of_week === null || val.day_of_week === undefined) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["day_of_week"],
          message: "Select a weekday for recurring gatherings.",
        });
      }
    } else if (!val.specific_date) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["specific_date"],
        message: "Select a date for dedicated gatherings.",
      });
    } else {
      const [y, m, d] = val.specific_date.split("-").map(Number);
      const dt = new Date(Date.UTC(y, m - 1, d));
      if (
        dt.getUTCFullYear() !== y ||
        dt.getUTCMonth() !== m - 1 ||
        dt.getUTCDate() !== d
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["specific_date"],
          message: "Enter a valid calendar date.",
        });
      }
    }

    if (val.to_time <= val.from_time) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["to_time"],
        message: "End time must be after start time.",
      });
    }
  });

export const PrayerCornerSettingsSchema = z.object({
  rosary_counter_enabled: z.boolean(),
  rosary_global_count: z.number().int().min(0).max(999_999_999).optional(),
});

export const PublicPrayerIntentionSchema = z.object({
  author_name: z.string().trim().max(60).optional().default("Anonymous"),
  request_text: z
    .string()
    .trim()
    .min(3, "Please enter your prayer intention.")
    .max(1000, "Intention must be under 1000 characters."),
  visibility: z.enum(["public", "private"]),
});

export const PrayerUpsertSchema = z
  .object({
    id: z.string().uuid().optional(),
    prayer_name: z.string().trim().min(2).max(140),
    slug: z.string().trim().min(2).max(120).optional(),
    display_order: z.coerce.number().int().min(1).max(999),
    content_format: z.enum(["markdown", "plain_text", "gdrive_link"]),
    prayer_content: z.string().trim().max(20000).nullable().optional(),
    gdrive_url: optionalUrlSchema.nullable().optional(),
    excerpt: z.string().trim().max(280).default(""),
    is_published: z.boolean().default(true),
  })
  .superRefine((val, ctx) => {
    if (
      (val.content_format === "markdown" ||
        val.content_format === "plain_text") &&
      !val.prayer_content?.trim()
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["prayer_content"],
        message: "Prayer content is required for Markdown or Normal text format.",
      });
    }
    if (val.content_format === "gdrive_link" && !val.gdrive_url?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["gdrive_url"],
        message: "Google Drive link is required when Google Drive format is chosen.",
      });
    }
  });

export const MaterialUpsertSchema = z
  .object({
    id: z.string().uuid().optional(),
    title: z.string().trim().min(2).max(140),
    slug: z.string().trim().min(2).max(120).optional(),
    display_order: z.coerce.number().int().min(1).max(999),
    content_format: z.enum([
      "markdown",
      "plain_text",
      "gdrive_link",
      "file_upload",
    ]),
    content: z.string().trim().max(20000).nullable().optional(),
    gdrive_url: optionalUrlSchema.nullable().optional(),
    file_asset_id: z.string().uuid().nullable().optional(),
    excerpt: z.string().trim().max(280).default(""),
    is_published: z.boolean().default(true),
  })
  .superRefine((val, ctx) => {
    if (
      (val.content_format === "markdown" ||
        val.content_format === "plain_text") &&
      !val.content?.trim()
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["content"],
        message:
          "Material content is required for Markdown or Normal text format.",
      });
    }
    if (val.content_format === "gdrive_link" && !val.gdrive_url?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["gdrive_url"],
        message:
          "Google Drive link is required when Google Drive format is chosen.",
      });
    }
    if (val.content_format === "file_upload" && !val.file_asset_id) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["file_asset_id"],
        message: "Please upload an image or PDF file.",
      });
    }
  });

export const GalleryUpsertSchema = z
  .object({
    id: z.string().uuid().optional(),
    media_type: z.enum(["photo", "video"]),
    title: z.string().trim().min(2).max(160),
    caption: z.string().trim().max(500).nullable().optional(),
    alt_text: z.string().trim().max(300).default(""),
    media_asset_id: z.string().uuid().nullable().optional().or(z.literal("")),
    external_folder_url: optionalUrlSchema.nullable().optional(),
    instagram_video_url: optionalUrlSchema.nullable().optional(),
    team_id: z.string().uuid().nullable().optional().or(z.literal("")),
    captured_date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    display_order: z.coerce.number().int().min(1).max(9999).optional(),
    is_published: z.boolean().default(false),
  })
  .superRefine((val, ctx) => {
    if (val.media_type === "photo") {
      if (!val.media_asset_id && !val.external_folder_url?.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["media_asset_id"],
          message: "Upload a photo to R2 or provide an external gallery link.",
        });
      }
    } else if (!val.instagram_video_url?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["instagram_video_url"],
        message: "Provide an Instagram Reel/Video link.",
      });
    }
  });

export const ActivityUpsertSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(2).max(160),
  slug: z.string().trim().min(2).max(120).optional(),
  activity_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  cover_image_id: z.string().uuid().nullable().optional().or(z.literal("")),
  fallback_image_url: z.string().trim().max(300).nullable().optional(),
  image_alt: z.string().trim().min(2, "Alt text is required").max(300),
  summary: z.string().trim().min(10).max(500),
  description: z.string().trim().min(10).max(5000),
  team_id: z.string().uuid().nullable().optional().or(z.literal("")),
  display_order: z.coerce.number().int().min(1).max(9999).optional(),
  is_published: z.boolean().default(true),
});

export const AnnouncementUpsertSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(2).max(180),
  announced_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  description: z.string().trim().min(5).max(1500),
  is_new: z.boolean().default(true),
  team_id: z.string().uuid().nullable().optional().or(z.literal("")),
  display_order: z.coerce.number().int().min(1).max(9999).optional(),
  is_published: z.boolean().default(true),
});

const MembershipPermissionSchema = z.object({
  team_id: z.string().uuid(),
  can_read_announcements: z.boolean().default(true),
  can_create_announcements: z.boolean().default(false),
  can_read_activities: z.boolean().default(true),
  can_create_activities: z.boolean().default(false),
  can_read_private_prayer_requests: z.boolean().default(false),
  can_manage_prayer_corner: z.boolean().default(false),
  can_manage_prayers: z.boolean().default(false),
  can_manage_team_members: z.boolean().default(false),
  can_manage_team_groups: z.boolean().default(false),
  can_manage_gallery_images: z.boolean().default(false),
  can_manage_gallery_videos: z.boolean().default(false),
  can_manage_calendar: z.boolean().default(false),
});

export const TeamGroupUpsertSchema = z.object({
  id: z.string().uuid().optional(),
  team_id: z.string().uuid(),
  display_order: z.coerce.number().int().min(1).max(999).default(1),
  name: z.string().trim().min(2).max(160),
  area: z.string().trim().min(1).max(100).default("Pala"),
  members_count: z.coerce.number().int().min(0).max(5000).default(0),
  is_active: z.boolean().default(true),
});

export const TeamMemberUpsertSchema = z.object({
  id: z.string().uuid().optional(),
  team_id: z.string().uuid(),
  group_id: z.string().uuid().nullable().optional().or(z.literal("")),
  member_tier: z
    .enum([
      "leader",
      "coordinator",
      "assistant_coordinator",
      "core_team_coordinator",
      "core_team_asst_coordinator",
      "core_member",
      "responsible",
      "elder",
      "chaplain",
      "animator",
      "member",
    ])
    .default("member"),
  role_label: z.string().trim().min(1).max(120).default("Member"),
  full_name: z.string().trim().min(2).max(140),
  initials: z.string().trim().max(4).optional().default(""),
  phone_display: z.string().trim().max(40).nullable().optional(),
  photo_asset_id: z.string().uuid().nullable().optional().or(z.literal("")),
  note: z.string().trim().max(300).nullable().optional(),
  display_order: z.coerce.number().int().min(1).max(999).optional(),
  is_active: z.boolean().default(true),
});

export const AdminUserCreateSchema = z.object({
  email: z.string().trim().email(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128),
  full_name: z.string().trim().min(2).max(120),
  role: z.enum(["super_admin", "team_admin"]),
  memberships: z.array(MembershipPermissionSchema).default([]),
});

export const AdminUserUpdateSchema = z.object({
  full_name: z.string().trim().min(2).max(120).optional(),
  role: z.enum(["super_admin", "team_admin"]).optional(),
  is_active: z.boolean().optional(),
  memberships: z.array(MembershipPermissionSchema).optional(),
});

export const CONTACT_ENQUIRY_TYPES = [
  "About Jesus Youth",
  "Programes & Gatherings",
  "Spritual Guide",
  "Vocation & Discernment guide",
  "Others",
] as const;

export const ContactMessageSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Please enter your full name (at least 2 characters).")
    .max(120, "Name is too long."),
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address, e.g. name@example.com.")
    .max(180, "Email address is too long."),
  phone: z
    .string()
    .trim()
    .refine(
      (val) => {
        const digits = val.replace(/\D/g, "");
        return digits.length >= 10 && digits.length <= 15 && /^[+\d\s\-()]+$/.test(val);
      },
      { message: "Please enter a valid mobile number (10–15 digits)." }
    ),
  enquiry_type: z.enum(CONTACT_ENQUIRY_TYPES),
  message: z
    .string()
    .trim()
    .min(10, "Please write at least 10 characters in your message.")
    .max(500, "Message must be 500 characters or fewer."),
});

const contactDirectoryPhoneSchema = z
  .string()
  .trim()
  .min(7, "Phone number must be at least 7 characters.")
  .max(24, "Phone number must be 24 characters or fewer.")
  .regex(
    /^[+\d][\d\s\-()Xx]+$/,
    "Enter a valid phone number (digits, +, spaces, dashes, or parentheses)."
  );

export const ContactSettingsSchema = z.object({
  general_email: z
    .string()
    .trim()
    .email("Enter a valid general enquiries email address.")
    .max(180, "Email must be 180 characters or fewer."),
  general_note: z
    .string()
    .trim()
    .max(200, "Note must be 200 characters or fewer."),
  director_label: z
    .string()
    .trim()
    .min(2, "Director label must be at least 2 characters.")
    .max(60, "Director label must be 60 characters or fewer."),
  director_name: z
    .string()
    .trim()
    .min(2, "Director name must be at least 2 characters.")
    .max(120, "Director name must be 120 characters or fewer."),
  director_subtitle: z
    .string()
    .trim()
    .max(160, "Subtitle must be 160 characters or fewer."),
  director_phone: contactDirectoryPhoneSchema,
  director_email: z
    .string()
    .trim()
    .email("Enter a valid director email address.")
    .max(180, "Email must be 180 characters or fewer."),
  director_photo_asset_id: z.string().uuid().nullable().optional(),
  coordinator_label: z
    .string()
    .trim()
    .min(2, "Coordinator label must be at least 2 characters.")
    .max(60, "Coordinator label must be 60 characters or fewer."),
  coordinator_name: z
    .string()
    .trim()
    .min(2, "Coordinator name must be at least 2 characters.")
    .max(120, "Coordinator name must be 120 characters or fewer."),
  coordinator_subtitle: z
    .string()
    .trim()
    .max(160, "Subtitle must be 160 characters or fewer."),
  coordinator_phone: contactDirectoryPhoneSchema,
  coordinator_email: z
    .string()
    .trim()
    .email("Enter a valid coordinator email address.")
    .max(180, "Email must be 180 characters or fewer."),
  coordinator_photo_asset_id: z.string().uuid().nullable().optional(),
  instagram_url: optionalUrlSchema,
  youtube_url: optionalUrlSchema,
  facebook_url: optionalUrlSchema,
  whatsapp_url: optionalUrlSchema,
});
