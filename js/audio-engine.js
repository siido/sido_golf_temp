/**
 * 골프 스윙 템포 메트로놈 - 오디오 엔진
 * Web Audio API를 사용한 메트로놈 사운드 생성 및 관리
 */

class AudioEngine {
    constructor() {
        this.audioContext = null;
        this.masterGainNode = null;
        this.volume = 0.7;
        this.soundType = 'beep';
        this.isInitialized = false;
        
        // 음성 합성 설정
        this.speechSynthesis = window.speechSynthesis;
        this.voiceEnabled = false;
        
        // 배경 음악 설정
        this.backgroundMusicType = 'none';
        this.musicGainNode = null;
        
        // 효과음 설정
        this.soundEffectsEnabled = true;
        
        // 백그라운드 메트로놈 설정
        this.backgroundMetronomeEnabled = false;
        
        // 사운드 설정
        this.soundConfigs = {
            beep: {
                frequency: 800,
                duration: 0.1,
                type: 'sine'
            },
            click: {
                frequency: 1200,
                duration: 0.05,
                type: 'square'
            },
            wood: {
                frequency: 400,
                duration: 0.15,
                type: 'sawtooth'
            },
            scale: {
                frequency: 261.63, // C4 (도)
                duration: 0.2,
                type: 'sine',
                useScale: true
            },
            voice: {
                frequency: 600,
                duration: 0.8,
                type: 'sine',
                useVoice: true
            }
        };
        
        // 스윙 단계별 사운드 설정
        this.phaseAudioConfigs = {
            ready: {
                frequency: 600,
                duration: 0.2,
                volume: 0.8,
                scaleNote: 261.63 // C4 (도)
            },
            sway: {
                frequency: 800,
                duration: 0.15,
                volume: 1.0,
                scaleNote: 329.63 // E4 (미)
            },
            set: {
                frequency: 1000,
                duration: 0.1,
                volume: 0.9,
                scaleNote: 392.00 // G4 (솔)
            },
            through: {
                frequency: 700,
                duration: 0.25,
                volume: 1.0,
                scaleNote: 523.25 // C5 (도)
            },
            hold: {
                frequency: 900,
                duration: 0.12,
                volume: 0.95,
                scaleNote: 349.23 // F4 (파)
            }
        };
    }
    
    /**
     * 오디오 컨텍스트 초기화
     */
    async initAudio() {
        if (this.isInitialized) {
            return true;
        }
        
        try {
            // 오디오 컨텍스트 생성
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            
            // 마스터 게인 노드 생성
            this.masterGainNode = this.audioContext.createGain();
            this.masterGainNode.connect(this.audioContext.destination);
            this.masterGainNode.gain.value = this.volume;
            
            // 모바일 오디오 이슈 해결을 위한 더미 사운드 재생
            await this.playDummySound();
            
            // 오디오 컨텍스트가 suspended 상태일 경우 resume
            if (this.audioContext.state === 'suspended') {
                await this.audioContext.resume();
            }
            
            this.isInitialized = true;
            console.log('Audio Engine initialized successfully');
            return true;
        } catch (error) {
            console.error('Failed to initialize audio:', error);
            return false;
        }
    }
    
    /**
     * 모바일 오디오 활성화를 위한 더미 사운드 재생
     */
    async playDummySound() {
        try {
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);
            
            oscillator.type = 'sine';
            oscillator.frequency.setValueAtTime(440, this.audioContext.currentTime);
            
            // 무음으로 재생 (0 볼륨)
            gainNode.gain.setValueAtTime(0, this.audioContext.currentTime);
            
            oscillator.start(this.audioContext.currentTime);
            oscillator.stop(this.audioContext.currentTime + 0.1);
            
            // 약간의 지연
            await new Promise(resolve => setTimeout(resolve, 100));
            
        } catch (error) {
            console.warn('Dummy sound failed:', error);
        }
    }
    
    /**
     * 볼륨 설정
     * @param {number} volume - 0.0 ~ 1.0 사이의 볼륨 값
     */
    setVolume(volume) {
        this.volume = Math.max(0, Math.min(1, volume));
        if (this.masterGainNode) {
            this.masterGainNode.gain.value = this.volume;
        }
    }
    
    /**
     * 사운드 타입 설정
     * @param {string} soundType - 'beep', 'click', 'wood', 'voice' 중 하나
     */
    setSoundType(soundType) {
        if (this.soundConfigs.hasOwnProperty(soundType)) {
            this.soundType = soundType;
            
            // 음성 타입인 경우 음성 기능 활성화
            if (soundType === 'voice') {
                this.enableVoice(true);
            }
        }
    }
    
    /**
     * 음성 가이드 활성화/비활성화
     * @param {boolean} enabled - 음성 활성화 여부
     */
    enableVoice(enabled) {
        this.voiceEnabled = enabled && !!this.speechSynthesis;
        
        if (this.voiceEnabled) {
            // 음성 목록 로드
            this.loadVoices();
        }
    }
    
    /**
     * 음성 목록 로드
     */
    loadVoices() {
        if (!this.speechSynthesis) return;
        
        // 음성이 로드될 때까지 대기
        const loadVoices = () => {
            const voices = this.speechSynthesis.getVoices();
            if (voices.length === 0) {
                setTimeout(loadVoices, 100);
            }
        };
        
        // voiceschanged 이벤트 리스너 등록
        this.speechSynthesis.onvoiceschanged = loadVoices;
        loadVoices();
    }
    
    /**
     * 배경 음악 타입 설정
     * @param {string} musicType - 'none', 'classic', 'jazz', 'ambient', 'nature', 'electronic'
     */
    setBackgroundMusicType(musicType) {
        const validTypes = ['none', 'classic', 'jazz', 'ambient', 'nature', 'electronic'];
        if (validTypes.includes(musicType)) {
            this.backgroundMusicType = musicType;
        }
    }
    
    /**
     * 효과음 활성화/비활성화
     * @param {boolean} enabled - 효과음 활성화 여부
     */
    enableSoundEffects(enabled) {
        this.soundEffectsEnabled = enabled;
    }
    
    /**
     * 백그라운드 메트로놈 활성화/비활성화
     * @param {boolean} enabled - 백그라운드 메트로놈 활성화 여부
     */
    enableBackgroundMetronome(enabled) {
        this.backgroundMetronomeEnabled = enabled;
        console.log(`Background metronome ${enabled ? 'enabled' : 'disabled'}`);
    }
    
    /**
     * 백그라운드 메트로놈 틱 사운드 재생
     * @param {number} scheduledTime - 예약된 재생 시간 (Audio Context time in seconds)
     */
    playBackgroundTick(scheduledTime = null) {
        if (!this.isInitialized || !this.backgroundMetronomeEnabled) {
            return;
        }
        
        try {
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(this.masterGainNode);
            
            // 백그라운드 메트로놈 전용 사운드 설정
            oscillator.type = 'triangle';
            oscillator.frequency.setValueAtTime(2400, this.audioContext.currentTime);
            
            // 정밀한 타이밍 계산
            const startTime = scheduledTime || this.audioContext.currentTime;
            const duration = 0.015; // 15ms - 더 짧고 깔끔한 틱
            
            // 동적 볼륨 조정 (메인 볼륨에 비례)
            const baseVolume = this.volume * 0.012; // 1.2% - 더욱 미세하게
            const adjustedVolume = Math.max(0.0005, Math.min(baseVolume, 0.03));
            
            // 급격한 페이드 인/아웃 (더 자연스럽게)
            gainNode.gain.setValueAtTime(0, startTime);
            gainNode.gain.linearRampToValueAtTime(adjustedVolume, startTime + 0.001);
            gainNode.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
            
            // 정밀한 타이밍으로 재생
            oscillator.start(startTime);
            oscillator.stop(startTime + duration);
            
            // 디버깅 로그 (성능상 필요시만 활성화)
            // console.debug(`Background tick scheduled at ${startTime.toFixed(4)}s`);
            
        } catch (error) {
            console.error('Error playing background tick:', error);
        }
    }
    
    /**
     * 백그라운드 메트로놈 정지
     * 템포 컨트롤러에서 타이머 관리하므로 별도 정지 작업 불필요
     */
    stopBackgroundMetronome() {
        this.backgroundMetronomeEnabled = false;
        console.log('Background metronome stopped');
    }
    
    /**
     * 기본 메트로놈 사운드 재생
     * @param {number} frequency - 사운드 주파수 (옵션)
     * @param {number} duration - 사운드 지속시간 (옵션)
     */
    playSound(frequency = null, duration = null) {
        if (!this.isInitialized) {
            console.warn('Audio engine not initialized');
            return;
        }
        
        const config = this.soundConfigs[this.soundType];
        const freq = frequency || config.frequency;
        const dur = duration || config.duration;
        
        try {
            // 오실레이터 생성
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();
            
            // 연결
            oscillator.connect(gainNode);
            gainNode.connect(this.masterGainNode);
            
            // 설정
            oscillator.type = config.type;
            oscillator.frequency.setValueAtTime(freq, this.audioContext.currentTime);
            
            // 볼륨 엔벨로프 (부드러운 페이드 인/아웃)
            const now = this.audioContext.currentTime;
            gainNode.gain.setValueAtTime(0, now);
            gainNode.gain.linearRampToValueAtTime(0.7, now + 0.01);
            gainNode.gain.exponentialRampToValueAtTime(0.001, now + dur);
            
            // 재생
            oscillator.start(now);
            oscillator.stop(now + dur);
            
        } catch (error) {
            console.error('Error playing sound:', error);
        }
    }
    
    /**
     * 스윙 단계별 사운드 재생
     * @param {string} phase - 'ready', 'sway', 'set', 'through' 중 하나
     */
    playPhaseSound(phase) {
        if (!this.isInitialized) {
            console.warn('Audio engine not initialized');
            return;
        }
        
        // 레디 단계는 항상 음성으로만 재생 (효과음 없음)
        if (phase === 'ready') {
            this.playVoiceGuide(phase);
        } else {
            // 음성 가이드가 활성화된 경우
            if (this.soundType === 'voice' && this.voiceEnabled) {
                this.playVoiceGuide(phase);
            } else if (this.soundEffectsEnabled) {
                // 효과음이 활성화된 경우에만 악기 사운드 재생
                this.playInstrumentalSound(phase);
            }
        }
        
        // 배경 음악 재생
        if (this.backgroundMusicType !== 'none') {
            this.playBackgroundMusic(phase);
        }
    }
    
    /**
     * 음성 가이드 재생
     * @param {string} phase - 스윙 단계
     */
    playVoiceGuide(phase) {
        if (!this.speechSynthesis) {
            console.warn('Speech synthesis not supported');
            return;
        }
        
        const voiceTexts = {
            ready: 'Ready',
            sway: 'Sway', 
            set: 'Set',
            through: 'Through',
            hold: 'Hold'
        };
        
        const text = voiceTexts[phase];
        if (!text) return;
        
        try {
            // 기존 음성 중지
            this.speechSynthesis.cancel();
            
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.rate = 1.2; // 약간 빠르게
            utterance.pitch = 1.1; // 약간 높은 음조
            utterance.volume = this.volume;
            
            // 영어 음성 선택 (가능한 경우)
            const voices = this.speechSynthesis.getVoices();
            const englishVoice = voices.find(voice => 
                voice.lang.startsWith('en') && 
                (voice.name.includes('Google') || voice.name.includes('Microsoft'))
            );
            if (englishVoice) {
                utterance.voice = englishVoice;
            }
            
            this.speechSynthesis.speak(utterance);
            
        } catch (error) {
            console.error('Error playing voice guide:', error);
            // 음성 실패 시 기본 사운드로 대체
            this.playInstrumentalSound(phase);
        }
    }
    
    /**
     * 악기 사운드 재생 (기존 로직)
     * @param {string} phase - 스윙 단계
     */
    playInstrumentalSound(phase) {
        const phaseConfig = this.phaseAudioConfigs[phase];
        const baseConfig = this.soundConfigs[this.soundType];
        
        if (!phaseConfig) {
            console.warn(`Unknown phase: ${phase}`);
            return;
        }
        
        try {
            // 오실레이터 생성
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();
            const filterNode = this.audioContext.createBiquadFilter();
            
            // 연결
            oscillator.connect(filterNode);
            filterNode.connect(gainNode);
            gainNode.connect(this.masterGainNode);
            
            // 오실레이터 설정
            oscillator.type = baseConfig.type;
            
            // 상승 음계 타입인 경우 음계 주파수 사용
            const frequency = (this.soundType === 'scale') ? 
                phaseConfig.scaleNote : phaseConfig.frequency;
            oscillator.frequency.setValueAtTime(frequency, this.audioContext.currentTime);
            
            // 필터 설정 (단계별 특색)
            filterNode.type = 'lowpass';
            filterNode.frequency.setValueAtTime(frequency * 2, this.audioContext.currentTime);
            filterNode.Q.setValueAtTime(1, this.audioContext.currentTime);
            
            // 볼륨 엔벨로프
            const now = this.audioContext.currentTime;
            const volume = phaseConfig.volume * this.volume;
            
            gainNode.gain.setValueAtTime(0, now);
            gainNode.gain.linearRampToValueAtTime(volume, now + 0.02);
            gainNode.gain.exponentialRampToValueAtTime(0.001, now + phaseConfig.duration);
            
            // 특별한 효과 추가
            this.addPhaseEffects(oscillator, gainNode, filterNode, phase, now, phaseConfig.duration);
            
            // 재생
            oscillator.start(now);
            oscillator.stop(now + phaseConfig.duration);
            
        } catch (error) {
            console.error(`Error playing phase sound for ${phase}:`, error);
        }
    }
    
    /**
     * 배경 음악 재생
     * @param {string} phase - 스윙 단계
     */
    playBackgroundMusic(phase) {
        if (this.backgroundMusicType === 'none') return;
        
        try {
            // 배경 음악 타입별 설정
            const musicStyles = {
                classic: {
                    ready: [261.63, 329.63, 392.00], // C major
                    sway: [293.66, 369.99, 440.00],  // D minor  
                    set: [329.63, 415.30, 493.88],   // E minor
                    through: [246.94, 311.13, 369.99], // B diminished
                    hold: [277.18, 349.23, 415.30],   // C# diminished
                    waveType: 'triangle',
                    volume: 0.12
                },
                jazz: {
                    ready: [261.63, 329.63, 392.00, 466.16], // C maj7
                    sway: [293.66, 369.99, 440.00, 523.25],  // D min7
                    set: [329.63, 415.30, 493.88, 587.33],   // E min7
                    through: [246.94, 311.13, 369.99, 440.00], // B min7b5
                    hold: [277.18, 349.23, 415.30, 493.88],   // C# min7
                    waveType: 'sawtooth',
                    volume: 0.10
                },
                ambient: {
                    ready: [130.81, 196.00, 261.63], // 낮은 옥타브 C
                    sway: [146.83, 220.00, 293.66],  // 낮은 옥타브 D
                    set: [164.81, 246.94, 329.63],   // 낮은 옥타브 E
                    through: [123.47, 185.00, 246.94], // 낮은 옥타브 B
                    hold: [138.59, 207.65, 277.18],   // 낮은 옥타브 C#
                    waveType: 'sine',
                    volume: 0.08
                },
                nature: {
                    ready: [261.63, 392.00, 523.25], // C 펜타토닉
                    sway: [293.66, 440.00, 587.33],  // D 펜타토닉
                    set: [329.63, 493.88, 659.25],   // E 펜타토닉
                    through: [246.94, 369.99, 493.88], // G 펜타토닉
                    hold: [277.18, 415.30, 554.37],   // A 펜타토닉
                    waveType: 'triangle',
                    volume: 0.06
                },
                electronic: {
                    ready: [261.63, 523.25], // 옥타브 C
                    sway: [293.66, 587.33],  // 옥타브 D
                    set: [329.63, 659.25],   // 옥타브 E
                    through: [246.94, 493.88], // 옥타브 B
                    hold: [277.18, 554.37],   // 옥타브 C#
                    waveType: 'square',
                    volume: 0.08
                }
            };
            
            const style = musicStyles[this.backgroundMusicType];
            if (!style) return;
            
            const chord = style[phase] || style.ready;
            const now = this.audioContext.currentTime;
            
            chord.forEach((frequency, index) => {
                const oscillator = this.audioContext.createOscillator();
                const gainNode = this.audioContext.createGain();
                const filterNode = this.audioContext.createBiquadFilter();
                
                oscillator.connect(filterNode);
                filterNode.connect(gainNode);
                gainNode.connect(this.masterGainNode);
                
                oscillator.type = style.waveType;
                oscillator.frequency.setValueAtTime(frequency, now);
                
                // 필터로 부드럽게
                filterNode.type = 'lowpass';
                filterNode.frequency.setValueAtTime(frequency * 1.5, now);
                
                // 배경 음악은 작은 볼륨으로
                const volume = this.volume * style.volume;
                gainNode.gain.setValueAtTime(0, now);
                gainNode.gain.linearRampToValueAtTime(volume, now + 0.1);
                gainNode.gain.exponentialRampToValueAtTime(0.001, now + 2.0);
                
                oscillator.start(now + index * 0.03); // 아르페지오 효과
                oscillator.stop(now + 2.0);
            });
            
        } catch (error) {
            console.error('Error playing background music:', error);
        }
    }
    
    /**
     * 스윙 단계별 특별 효과 추가
     * @param {OscillatorNode} oscillator 
     * @param {GainNode} gainNode 
     * @param {BiquadFilterNode} filterNode 
     * @param {string} phase 
     * @param {number} startTime 
     * @param {number} duration 
     */
    addPhaseEffects(oscillator, gainNode, filterNode, phase, startTime, duration) {
        switch (phase) {
            case 'ready':
                // 준비 단계: 안정적인 톤
                break;
                
            case 'sway':
                // 백스윙: 상승하는 톤
                oscillator.frequency.exponentialRampToValueAtTime(
                    this.phaseAudioConfigs.sway.frequency * 1.2,
                    startTime + duration * 0.8
                );
                break;
                
            case 'set':
                // 탑에서 멈춤: 짧고 날카로운 톤
                filterNode.frequency.linearRampToValueAtTime(
                    this.phaseAudioConfigs.set.frequency * 4,
                    startTime + duration * 0.3
                );
                filterNode.frequency.exponentialRampToValueAtTime(
                    this.phaseAudioConfigs.set.frequency,
                    startTime + duration
                );
                break;
                
            case 'through':
                // 다운스윙: 하강하는 강한 톤
                oscillator.frequency.exponentialRampToValueAtTime(
                    this.phaseAudioConfigs.through.frequency * 0.7,
                    startTime + duration
                );
                gainNode.gain.setValueAtTime(0, startTime);
                gainNode.gain.linearRampToValueAtTime(
                    this.phaseAudioConfigs.through.volume * this.volume,
                    startTime + duration * 0.1
                );
                gainNode.gain.linearRampToValueAtTime(
                    this.phaseAudioConfigs.through.volume * this.volume * 0.8,
                    startTime + duration * 0.7
                );
                gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
                break;
        }
    }
    
    /**
     * 복합 사운드 재생 (화음)
     * @param {Array} frequencies - 주파수 배열
     * @param {number} duration - 지속시간
     */
    playChord(frequencies, duration = 0.2) {
        if (!this.isInitialized) {
            console.warn('Audio engine not initialized');
            return;
        }
        
        const now = this.audioContext.currentTime;
        
        frequencies.forEach((freq, index) => {
            try {
                const oscillator = this.audioContext.createOscillator();
                const gainNode = this.audioContext.createGain();
                
                oscillator.connect(gainNode);
                gainNode.connect(this.masterGainNode);
                
                oscillator.type = 'sine';
                oscillator.frequency.setValueAtTime(freq, now);
                
                const volume = this.volume / frequencies.length; // 각 톤의 볼륨 조정
                gainNode.gain.setValueAtTime(0, now);
                gainNode.gain.linearRampToValueAtTime(volume, now + 0.01);
                gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration);
                
                oscillator.start(now);
                oscillator.stop(now + duration);
                
            } catch (error) {
                console.error(`Error playing chord tone ${index}:`, error);
            }
        });
    }
    
    /**
     * 성공/완료 사운드
     */
    playSuccessSound() {
        const successChord = [523.25, 659.25, 783.99]; // C, E, G (C major chord)
        this.playChord(successChord, 0.5);
    }
    
    /**
     * 오디오 컨텍스트 정리
     */
    cleanup() {
        // 백그라운드 메트로놈 비활성화
        this.backgroundMetronomeEnabled = false;
        
        if (this.audioContext && this.audioContext.state !== 'closed') {
            this.audioContext.close();
        }
        this.isInitialized = false;
        this.audioContext = null;
        this.masterGainNode = null;
    }
    
    /**
     * 오디오 컨텍스트 상태 확인
     */
    getState() {
        return {
            initialized: this.isInitialized,
            contextState: this.audioContext ? this.audioContext.state : 'none',
            volume: this.volume,
            soundType: this.soundType
        };
    }
    
    /**
     * 오디오 지원 여부 확인
     */
    static isSupported() {
        return !!(window.AudioContext || window.webkitAudioContext);
    }
}

// 전역 오디오 엔진 인스턴스 생성
window.audioEngine = new AudioEngine();