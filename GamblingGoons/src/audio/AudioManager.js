export class AudioManager {
    constructor() {
        this.music = null;
        this.musicVolume = 0.3;
        this.isFading = false;
    }

    playMusic(path, volume = 0.3) {
        // Evitar duplicar la música.
        if (this.music) {
            if (this.music.src.endsWith(path)) {
                if (this.music.paused) {
                    this.music.play().catch(console.warn);
                }
                return;
            }

            this.stopMusic();
        }

        this.musicVolume = volume;

        this.music = new Audio(path);
        this.music.loop = true;
        this.music.volume = volume;

        this.music.play().catch(error => {
            console.warn('[AUDIO] No se pudo reproducir la música:', error);
        });
    }

    setVolume(volume) {
        this.musicVolume = Math.max(0, Math.min(1, volume));

        if (this.music) {
            this.music.volume = this.musicVolume;
        }
    }

    pauseMusic() {
        this.music?.pause();
    }

    resumeMusic() {
        if (this.music?.paused) {
            this.music.play().catch(console.warn);
        }
    }

    stopMusic() {
        if (!this.music) return;

        this.music.pause();
        this.music.currentTime = 0;
        this.music.src = '';
        this.music = null;
    }

    fadeOut(duration = 2000) {
        if (!this.music || this.isFading) return;

        this.isFading = true;

        const audio = this.music;
        const initialVolume = audio.volume;
        const startTime = performance.now();

        const animate = currentTime => {
            if (this.music !== audio) {
                this.isFading = false;
                return;
            }

            const progress = Math.min(
                (currentTime - startTime) / duration,
                1
            );

            audio.volume = initialVolume * (1 - progress);

            if (progress < 1) {
                requestAnimationFrame(animate);
            } else {
                this.stopMusic();
                this.isFading = false;
            }
        };

        requestAnimationFrame(animate);
    }
}
