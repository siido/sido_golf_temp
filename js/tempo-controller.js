/**
 * 골프 스윙 템포 컨트롤러
 * 레디→스웨이→셋→쓰루 시퀀스 관리 및 템포 제어
 */

class TempoController {
    constructor() {
        this.isPlaying = false;
        this.currentPhaseIndex = 0;
        this.tempo = 80; // BPM
        this.volume = 70; // 0-100
        this.soundType = 'beep';
        this.sequenceType = 'standard';
        this.restDuration = 2; // 시퀀스 간 휴식 시간 (초)
        this.autoRepeat = true;
        this.backgroundMusic = 'none'; // 배경 음악 타입
        this.soundEffects = true; // 효과음 활성화 여부
        this.backgroundMetronome = false; // 백그라운드 메트로놈 활성화 여부
        
        // 프로골퍼 프리셋
        this.proGolferPresets = {
            76: { name: '타이거 우즈', description: '안정적이고 강력한 스윙' },
            82: { name: '로리 맥길로이', description: '빠르고 파워풀한 스윙' },
            68: { name: '어니 엘스', description: '부드럽고 우아한 스윙' },
            70: { name: '잭 니클라우스', description: '정확하고 클래식한 스윙' }
        };
        
        // 타이머 관리
        this.mainTimer = null;
        this.phaseTimers = [];
        
        // 스윙 시퀀스 정의 (프로골퍼 표준 3:1 템포 비율)
        this.sequences = {
            standard: {
                name: '표준 3:1 템포 (레디-스웨이-셋-쓰루)',
                phases: ['ready', 'sway', 'set', 'through'],
                timings: [2, 1.5, 1.5, 1], // 프로 표준: 레디(2) + 백스윙(1.5+1.5=3박) + 다운스윙(1박) = 3:1
                descriptions: ['어드레스 자세로 준비', '백스윙 시작', '탑에서 전환', '다운스윙 완료']
            },
            slow: {
                name: '느린 3:1 템포 (레디-스웨이-홀드-셋-쓰루)',
                phases: ['ready', 'sway', 'hold', 'set', 'through'],
                timings: [2.5, 1, 1, 1, 1], // 확장된 3:1 비율
                descriptions: ['어드레스 자세로 준비', '백스윙 시작', '백스윙 유지', '탑에서 멈춤', '다운스윙 완료']
            },
            fast: {
                name: '빠른 3:1 템포 (레디-스웨이-쓰루)',
                phases: ['ready', 'sway', 'through'],
                timings: [1.5, 3, 1], // 간소화된 3:1 비율
                descriptions: ['어드레스 자세로 준비', '백스윙 진행', '다운스윙 완료']
            }
        };
        
        // 콜백 함수들
        this.onPhaseChange = null;
        this.onSequenceComplete = null;
        this.onTempoUpdate = null;
    }
    
    /**
     * 템포 설정 (BPM)
     * @param {number} bpm - 분당 비트 수 (60-120)
     */
    setTempo(bpm) {
        this.tempo = Math.max(60, Math.min(120, bpm));
        
        // 백그라운드 메트로놈은 스케줄링 시스템에서 자동으로 동기화됨
        
        if (this.onTempoUpdate) {
            this.onTempoUpdate(this.tempo);
        }
    }
    
    /**
     * 볼륨 설정
     * @param {number} volume - 볼륨 (0-100)
     */
    setVolume(volume) {
        this.volume = Math.max(0, Math.min(100, volume));
        if (window.audioEngine) {
            window.audioEngine.setVolume(this.volume / 100);
        }
    }
    
    /**
     * 사운드 타입 설정
     * @param {string} soundType - 'beep', 'click', 'wood'
     */
    setSoundType(soundType) {
        this.soundType = soundType;
        if (window.audioEngine) {
            window.audioEngine.setSoundType(soundType);
        }
    }
    
    /**
     * 시퀀스 타입 설정
     * @param {string} sequenceType - 'standard', 'slow', 'fast'
     */
    setSequenceType(sequenceType) {
        if (this.sequences[sequenceType]) {
            this.sequenceType = sequenceType;
            this.currentPhaseIndex = 0;
        }
    }
    
    /**
     * 휴식 시간 설정
     * @param {number} duration - 시간 (초)
     */
    setRestDuration(duration) {
        this.restDuration = Math.max(1, Math.min(10, duration));
    }
    
    /**
     * 자동 반복 설정
     * @param {boolean} enabled - 자동 반복 여부
     */
    setAutoRepeat(enabled) {
        this.autoRepeat = enabled;
    }
    
    /**
     * 배경 음악 설정
     * @param {string} musicType - 배경 음악 타입
     */
    setBackgroundMusic(musicType) {
        this.backgroundMusic = musicType;
        if (window.audioEngine) {
            window.audioEngine.setBackgroundMusicType(musicType);
        }
    }
    
    /**
     * 효과음 설정
     * @param {boolean} enabled - 효과음 활성화 여부
     */
    setSoundEffects(enabled) {
        this.soundEffects = enabled;
        if (window.audioEngine) {
            window.audioEngine.enableSoundEffects(enabled);
        }
    }
    
    /**
     * 백그라운드 메트로놈 설정
     * @param {boolean} enabled - 백그라운드 메트로놈 활성화 여부
     */
    setBackgroundMetronome(enabled) {
        this.backgroundMetronome = enabled;
        if (window.audioEngine) {
            window.audioEngine.enableBackgroundMetronome(enabled);
        }
    }
    
    /**
     * 현재 시퀀스 정보 가져오기
     */
    getCurrentSequence() {
        return this.sequences[this.sequenceType];
    }
    
    /**
     * 현재 단계 정보 가져오기
     */
    getCurrentPhase() {
        const sequence = this.getCurrentSequence();
        const phaseIndex = this.currentPhaseIndex % sequence.phases.length;
        return {
            phase: sequence.phases[phaseIndex],
            index: phaseIndex,
            name: this.getPhaseDisplayName(sequence.phases[phaseIndex]),
            description: sequence.descriptions[phaseIndex],
            timing: sequence.timings[phaseIndex]
        };
    }
    
    /**
     * 단계명을 한글로 변환
     * @param {string} phase - 영문 단계명
     */
    getPhaseDisplayName(phase) {
        const phaseNames = {
            ready: '레디',
            sway: '스웨이',
            set: '셋',
            through: '쓰루',
            hold: '홀드'
        };
        return phaseNames[phase] || phase;
    }
    
    /**
     * BPM을 밀리초로 변환
     * @param {number} bpm - 분당 비트 수
     * @param {number} timing - 타이밍 배율
     */
    bpmToMs(bpm, timing = 1) {
        return (60 / bpm) * 1000 * timing;
    }
    
    /**
     * 메트로놈 시작
     */
    async start() {
        if (this.isPlaying) {
            return;
        }
        
        // 오디오 엔진 초기화
        if (window.audioEngine && !window.audioEngine.isInitialized) {
            const initialized = await window.audioEngine.initAudio();
            if (!initialized) {
                console.error('Failed to initialize audio engine');
                return;
            }
        }
        
        this.isPlaying = true;
        this.currentPhaseIndex = 0;
        
        // 초기 설정 적용
        this.setVolume(this.volume);
        this.setSoundType(this.soundType);
        this.setBackgroundMusic(this.backgroundMusic);
        this.setSoundEffects(this.soundEffects);
        
        // 시퀀스 시작
        this.playSequence();
        
        console.log('Tempo controller started');
    }
    
    /**
     * 메트로놈 정지
     */
    stop() {
        if (!this.isPlaying) {
            return;
        }
        
        this.isPlaying = false;
        this.clearAllTimers();
        this.currentPhaseIndex = 0;
        
        // 백그라운드 메트로놈 정지
        if (window.audioEngine) {
            window.audioEngine.stopBackgroundMetronome();
        }
        
        console.log('Tempo controller stopped');
    }
    
    /**
     * 모든 타이머 정리
     */
    clearAllTimers() {
        if (this.mainTimer) {
            clearTimeout(this.mainTimer);
            this.mainTimer = null;
        }
        
        this.phaseTimers.forEach(timer => clearTimeout(timer));
        this.phaseTimers = [];
    }
    
    /**
     * 시퀀스 재생
     */
    playSequence() {
        if (!this.isPlaying) {
            return;
        }
        
        const sequence = this.getCurrentSequence();
        let totalTime = 0;
        
        console.log(`Starting sequence: ${sequence.name} at tempo ${this.tempo} BPM`);
        
        // 백그라운드 메트로놈 스케줄링 (스윙 시퀀스와 완전 동기화)
        if (this.backgroundMetronome && window.audioEngine?.backgroundMetronomeEnabled) {
            this.scheduleBackgroundMetronome(sequence);
        }
        
        // 각 단계 재생 스케줄링 (정밀한 타이밍)
        sequence.phases.forEach((phase, index) => {
            const timing = sequence.timings[index];
            const delay = this.bpmToMs(this.tempo, timing);
            
            const timer = setTimeout(() => {
                if (!this.isPlaying) return;
                
                this.currentPhaseIndex = index;
                
                // 단계 재생 및 UI 업데이트
                this.playPhase(phase);
                
                // 단계 변경 콜백 실행
                if (this.onPhaseChange) {
                    const phaseInfo = this.getCurrentPhase();
                    this.onPhaseChange(phaseInfo);
                }
            }, totalTime);
            
            this.phaseTimers.push(timer);
            totalTime += delay;
        });
        
        console.log(`Total sequence duration: ${totalTime}ms`);
        
        // 시퀀스 완료 후 처리
        this.mainTimer = setTimeout(() => {
            if (!this.isPlaying) return;
            
            // 시퀀스 완료 콜백 실행
            if (this.onSequenceComplete) {
                this.onSequenceComplete();
            }
            
            // 자동 반복이 활성화된 경우
            if (this.autoRepeat) {
                console.log(`Rest period: ${this.restDuration}s before next sequence`);
                
                // 휴식 시간 후 다시 시작
                this.mainTimer = setTimeout(() => {
                    if (this.isPlaying) {
                        this.playSequence();
                    }
                }, this.restDuration * 1000);
            } else {
                // 자동 반복이 비활성화된 경우 정지
                console.log('Sequence complete - auto-repeat disabled');
                this.stop();
            }
        }, totalTime);
    }
    
    /**
     * 백그라운드 메트로놈을 스윙 시퀀스와 동기화하여 스케줄링
     * @param {Object} sequence - 스윙 시퀀스 정보
     */
    scheduleBackgroundMetronome(sequence) {
        if (!this.backgroundMetronome || !window.audioEngine || !window.audioEngine.backgroundMetronomeEnabled) {
            return;
        }
        
        const beatInterval = this.bpmToMs(this.tempo, 1); // 1박당 시간 (ms)
        let currentTime = 0;
        let totalSequenceTime = 0;
        
        // 전체 시퀀스 시간 계산
        sequence.timings.forEach(timing => {
            totalSequenceTime += this.bpmToMs(this.tempo, timing);
        });
        
        console.log(`Scheduling background metronome: ${Math.ceil(totalSequenceTime / beatInterval)} beats over ${totalSequenceTime}ms with ${beatInterval}ms intervals`);
        
        // Audio Context 현재 시간 기준으로 정밀 스케줄링
        const audioContext = window.audioEngine.audioContext;
        if (!audioContext) {
            console.warn('Audio context not available for precise scheduling');
            return;
        }
        
        const startTime = audioContext.currentTime;
        let beatCount = 0;
        
        // 시퀀스 전체 길이에 걸쳐 백그라운드 메트로놈 스케줄링
        while (currentTime < totalSequenceTime) {
            const audioStartTime = startTime + (currentTime / 1000); // Audio Context time (seconds)
            
            const timer = setTimeout(() => {
                if (!this.isPlaying || !this.backgroundMetronome || !window.audioEngine?.backgroundMetronomeEnabled) {
                    return;
                }
                
                // 정밀한 Audio Context 타이밍으로 재생
                window.audioEngine.playBackgroundTick(audioStartTime);
            }, currentTime);
            
            this.phaseTimers.push(timer);
            currentTime += beatInterval;
            beatCount++;
        }
        
        // 휴식 시간 동안의 메트로놈 (자동 반복이 활성화된 경우)
        if (this.autoRepeat && this.restDuration > 0) {
            const restDurationMs = this.restDuration * 1000;
            const restBeats = Math.floor(restDurationMs / beatInterval);
            
            console.log(`Scheduling ${restBeats} rest beats during ${this.restDuration}s rest period`);
            
            for (let i = 1; i <= restBeats; i++) {
                const restTime = totalSequenceTime + (i * beatInterval);
                const audioRestTime = startTime + (restTime / 1000);
                
                const timer = setTimeout(() => {
                    if (!this.isPlaying || !this.backgroundMetronome || !window.audioEngine?.backgroundMetronomeEnabled) {
                        return;
                    }
                    
                    // 휴식 시간 중에는 더 부드러운 틱 사운드 사용
                    window.audioEngine.playBackgroundTick(audioRestTime);
                }, restTime);
                
                this.phaseTimers.push(timer);
            }
        }
    }
    
    /**
     * 개별 단계 재생
     * @param {string} phase - 재생할 단계
     */
    playPhase(phase) {
        if (!this.isPlaying) {
            return;
        }
        
        try {
            // 오디오 재생
            if (window.audioEngine && window.audioEngine.isInitialized) {
                window.audioEngine.playPhaseSound(phase);
            }
            
            console.log(`Playing phase: ${this.getPhaseDisplayName(phase)}`);
        } catch (error) {
            console.error(`Error playing phase ${phase}:`, error);
        }
    }
    
    /**
     * 테스트 사운드 재생
     */
    playTestSound() {
        if (window.audioEngine) {
            if (!window.audioEngine.isInitialized) {
                window.audioEngine.initAudio().then(() => {
                    window.audioEngine.setVolume(this.volume / 100);
                    window.audioEngine.setSoundType(this.soundType);
                    window.audioEngine.playSound();
                });
            } else {
                window.audioEngine.setVolume(this.volume / 100);
                window.audioEngine.setSoundType(this.soundType);
                window.audioEngine.playSound();
            }
        }
    }
    
    /**
     * 프로골퍼 프리셋 정보 가져오기
     */
    getProGolferPreset(tempo) {
        return this.proGolferPresets[tempo] || null;
    }
    
    /**
     * 현재 템포에 해당하는 프로골퍼 정보
     */
    getCurrentProGolfer() {
        return this.getProGolferPreset(this.tempo);
    }
    
    /**
     * 현재 상태 정보 반환
     */
    getStatus() {
        return {
            isPlaying: this.isPlaying,
            currentPhase: this.getCurrentPhase(),
            tempo: this.tempo,
            volume: this.volume,
            soundType: this.soundType,
            sequenceType: this.sequenceType,
            restDuration: this.restDuration,
            autoRepeat: this.autoRepeat,
            backgroundMusic: this.backgroundMusic,
            soundEffects: this.soundEffects,
            backgroundMetronome: this.backgroundMetronome,
            sequence: this.getCurrentSequence(),
            proGolfer: this.getCurrentProGolfer()
        };
    }
    
    /**
     * 설정을 localStorage에 저장
     */
    saveSettings() {
        const settings = {
            tempo: this.tempo,
            volume: this.volume,
            soundType: this.soundType,
            sequenceType: this.sequenceType,
            restDuration: this.restDuration,
            autoRepeat: this.autoRepeat,
            backgroundMusic: this.backgroundMusic,
            soundEffects: this.soundEffects,
            backgroundMetronome: this.backgroundMetronome
        };
        
        try {
            localStorage.setItem('golf-tempo-settings', JSON.stringify(settings));
        } catch (error) {
            console.warn('Failed to save settings:', error);
        }
    }
    
    /**
     * localStorage에서 설정 로드
     */
    loadSettings() {
        try {
            const saved = localStorage.getItem('golf-tempo-settings');
            if (saved) {
                const settings = JSON.parse(saved);
                
                this.setTempo(settings.tempo || 80);
                this.setVolume(settings.volume || 70);
                this.setSoundType(settings.soundType || 'beep');
                this.setSequenceType(settings.sequenceType || 'standard');
                this.setRestDuration(settings.restDuration || 2);
                this.setAutoRepeat(settings.autoRepeat !== undefined ? settings.autoRepeat : true);
                this.setBackgroundMusic(settings.backgroundMusic || 'none');
                this.setSoundEffects(settings.soundEffects !== undefined ? settings.soundEffects : true);
                this.setBackgroundMetronome(settings.backgroundMetronome || false);
                
                return true;
            }
        } catch (error) {
            console.warn('Failed to load settings:', error);
        }
        
        return false;
    }
    
    /**
     * 정리 작업
     */
    cleanup() {
        this.stop();
        this.saveSettings();
        
        // 콜백 정리
        this.onPhaseChange = null;
        this.onSequenceComplete = null;
        this.onTempoUpdate = null;
    }
}

// 전역 템포 컨트롤러 인스턴스 생성
window.tempoController = new TempoController();