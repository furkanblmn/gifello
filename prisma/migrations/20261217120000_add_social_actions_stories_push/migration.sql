-- AlterTable
ALTER TABLE `users` ADD COLUMN `is_verified` BOOLEAN NOT NULL DEFAULT false,
    MODIFY `avatar_url` VARCHAR(2048) NULL,
    MODIFY `cover_url` VARCHAR(2048) NULL;

-- AlterTable
ALTER TABLE `posts` ADD COLUMN `music_source` VARCHAR(191) NULL,
    ADD COLUMN `music_title` VARCHAR(191) NULL,
    ADD COLUMN `views_count` INTEGER NOT NULL DEFAULT 0,
    MODIFY `type` ENUM('STANDARD', 'GOSSIP_CAULDRON', 'VIDEO') NOT NULL DEFAULT 'STANDARD';

-- AlterTable
ALTER TABLE `verification_tokens` ADD COLUMN `attempts` INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `post_media` MODIFY `media_url` VARCHAR(2048) NOT NULL,
    MODIFY `thumbnail_url` VARCHAR(2048) NULL;

-- AlterTable
ALTER TABLE `messages` ADD COLUMN `duration_ms` INTEGER NULL,
    ADD COLUMN `file_name` VARCHAR(191) NULL,
    ADD COLUMN `file_size_bytes` INTEGER NULL,
    ADD COLUMN `latitude` DECIMAL(10, 7) NULL,
    ADD COLUMN `location_label` VARCHAR(191) NULL,
    ADD COLUMN `longitude` DECIMAL(10, 7) NULL,
    ADD COLUMN `mime_type` VARCHAR(191) NULL,
    ADD COLUMN `shared_id` INTEGER NULL,
    ADD COLUMN `shared_preview_url` VARCHAR(2048) NULL,
    ADD COLUMN `shared_type` ENUM('STORY', 'POST', 'VIDEO') NULL,
    MODIFY `message_type` ENUM('TEXT', 'IMAGE', 'VIDEO', 'AUDIO', 'FILE', 'LOCATION', 'SHARE', 'SYSTEM') NOT NULL,
    MODIFY `media_url` VARCHAR(2048) NULL,
    MODIFY `thumbnail_url` VARCHAR(2048) NULL;

-- CreateTable
CREATE TABLE `stories` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `expires_at` DATETIME(3) NOT NULL,
    `deleted_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `stories_user_id_expires_at_idx`(`user_id`, `expires_at`),
    INDEX `stories_expires_at_idx`(`expires_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `story_slides` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `story_id` INTEGER NOT NULL,
    `sort_order` INTEGER NOT NULL,
    `media_url` VARCHAR(2048) NOT NULL,
    `thumbnail_url` VARCHAR(2048) NULL,
    `is_photo` BOOLEAN NOT NULL DEFAULT true,
    `duration_ms` INTEGER NULL,
    `texts` JSON NULL,
    `stickers` JSON NULL,
    `song_title` VARCHAR(191) NULL,
    `song_preview_url` VARCHAR(2048) NULL,
    `song_start_ms` INTEGER NULL,
    `song_end_ms` INTEGER NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `story_slides_story_id_idx`(`story_id`),
    UNIQUE INDEX `story_slides_story_id_sort_order_key`(`story_id`, `sort_order`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `story_views` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `story_id` INTEGER NOT NULL,
    `user_id` INTEGER NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `story_views_user_id_idx`(`user_id`),
    UNIQUE INDEX `story_views_story_id_user_id_key`(`story_id`, `user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `highlights` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `cover_url` VARCHAR(2048) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `highlights_user_id_idx`(`user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `highlight_slides` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `highlight_id` INTEGER NOT NULL,
    `sort_order` INTEGER NOT NULL,
    `media_url` VARCHAR(2048) NOT NULL,
    `thumbnail_url` VARCHAR(2048) NULL,
    `is_photo` BOOLEAN NOT NULL DEFAULT true,
    `duration_ms` INTEGER NULL,
    `texts` JSON NULL,
    `stickers` JSON NULL,
    `song_title` VARCHAR(191) NULL,
    `song_preview_url` VARCHAR(2048) NULL,
    `song_start_ms` INTEGER NULL,
    `song_end_ms` INTEGER NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `highlight_slides_highlight_id_idx`(`highlight_id`),
    UNIQUE INDEX `highlight_slides_highlight_id_sort_order_key`(`highlight_id`, `sort_order`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `device_tokens` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `platform` ENUM('IOS', 'ANDROID') NOT NULL,
    `token` VARCHAR(512) NOT NULL,
    `device_id` VARCHAR(191) NULL,
    `app_version` VARCHAR(191) NULL,
    `last_seen_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `device_tokens_token_key`(`token`),
    INDEX `device_tokens_user_id_idx`(`user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `stories` ADD CONSTRAINT `stories_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `story_slides` ADD CONSTRAINT `story_slides_story_id_fkey` FOREIGN KEY (`story_id`) REFERENCES `stories`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `story_views` ADD CONSTRAINT `story_views_story_id_fkey` FOREIGN KEY (`story_id`) REFERENCES `stories`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `story_views` ADD CONSTRAINT `story_views_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `highlights` ADD CONSTRAINT `highlights_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `highlight_slides` ADD CONSTRAINT `highlight_slides_highlight_id_fkey` FOREIGN KEY (`highlight_id`) REFERENCES `highlights`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `device_tokens` ADD CONSTRAINT `device_tokens_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

