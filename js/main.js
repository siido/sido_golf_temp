/**
 * 골프 스윙 템포 메트로놈 - 메인 애플리케이션
 * UI 이벤트 처리 및 시각적 피드백 관리
 */

class GolfTempoApp {
    constructor() {
        this.tempoController = window.tempoController;
        this.audioEngine = window.audioEngine;
        
        // DOM 엘리먼트 참조
        this.elements = {};
        
        // 초기화 완료 플래그
        this.initialized = false;
        
        // 이벤트 리스너 바인딩
        this.bindEvents();
    }
    
    /**
     * DOM 엘리먼트 초기화
     */
    initElements() {
        this.elements = {
            // 메인 컨트롤
            phaseText: document.getElementById('phaseText'),
            phaseDot: document.getElementById('phaseDot'),
            playBtn: document.getElementById('playBtn'),
            stopBtn: document.getElementById('stopBtn'),
            
            // 템포 컨트롤
            tempoSlider: document.getElementById('tempoSlider'),
            tempoInput: document.getElementById('tempoInput'),
            proGolferSelect: document.getElementById('proGolferSelect'),
            proGolferInfo: document.getElementById('proGolferInfo'),
            
            // 설정 컨트롤
            sequenceSelect: document.getElementById('sequenceSelect'),
            volumeSlider: document.getElementById('volumeSlider'),
            soundSelect: document.getElementById('soundSelect'),
            restDuration: document.getElementById('restDuration'),
            autoRepeat: document.getElementById('autoRepeat'),
            backgroundMusicSelect: document.getElementById('backgroundMusicSelect'),
            soundEffects: document.getElementById('soundEffects'),
            backgroundMetronome: document.getElementById('backgroundMetronome'),
            
            // 시각적 가이드
            swingPhases: document.querySelector('.swing-phases'),
            phaseCards: document.querySelectorAll('.phase-card')
        };
        
        // 엘리먼트 존재 확인
        const missingElements = Object.entries(this.elements)
            .filter(([key, element]) => !element)
            .map(([key]) => key);
            
        if (missingElements.length > 0) {
            console.error('Missing elements:', missingElements);
            return false;
        }
        
        return true;
    }
    
    /**
     * 이벤트 리스너 바인딩
     */
    bindEvents() {
        document.addEventListener('DOMContentLoaded', () => {
            this.initialize();
        });
    }
    
    /**
     * 애플리케이션 초기화
     */
    async initialize() {
        console.log('Initializing Golf Tempo App...');
        
        // DOM 엘리먼트 초기화
        if (!this.initElements()) {
            console.error('Failed to initialize DOM elements');
            return;
        }
        
        // 저장된 설정 로드
        this.loadSettings();
        
        // UI 초기화
        this.initializeUI();
        
        // 이벤트 리스너 설정
        this.setupEventListeners();
        
        // 템포 컨트롤러 콜백 설정
        this.setupTempoControllerCallbacks();
        
        // 오디오 엔진 체크
        this.checkAudioSupport();
        
        this.initialized = true;
        console.log('Golf Tempo App initialized successfully');
    }
    
    /**
     * 저장된 설정 로드
     */
    loadSettings() {
        if (this.tempoController) {
            this.tempoController.loadSettings();
        }
    }
    
    /**
     * UI 초기화
     */
    initializeUI() {
        const status = this.tempoController.getStatus();
        
        // 템포 설정
        this.elements.tempoSlider.value = status.tempo;
        this.elements.tempoInput.value = status.tempo;
        
        // 볼륨 설정
        this.elements.volumeSlider.value = status.volume;
        
        // 사운드 타입 설정
        this.elements.soundSelect.value = status.soundType;
        
        // 시퀀스 타입 설정
        this.elements.sequenceSelect.value = status.sequenceType;
        
        // 휴식 시간 설정
        this.elements.restDuration.value = status.restDuration;
        
        // 자동 반복 설정
        this.elements.autoRepeat.checked = status.autoRepeat;
        
        // 배경 음악 설정
        this.elements.backgroundMusicSelect.value = status.backgroundMusic;
        
        // 효과음 설정
        this.elements.soundEffects.checked = status.soundEffects;
        
        // 백그라운드 메트로놈 설정
        this.elements.backgroundMetronome.checked = status.backgroundMetronome;
        
        // 초기 단계 표시
        this.updatePhaseDisplay('ready');
        
        // 시퀀스 정보 업데이트
        this.updateSequenceInfo();
        
        // 프로골퍼 정보 초기화
        this.updateProGolferInfo();
    }
    
    /**
     * 이벤트 리스너 설정
     */
    setupEventListeners() {
        // 재생/정지 버튼
        this.elements.playBtn.addEventListener('click', () => this.startMetronome());
        this.elements.stopBtn.addEventListener('click', () => this.stopMetronome());
        
        // 템포 컨트롤
        this.elements.tempoSlider.addEventListener('input', (e) => {
            const value = parseInt(e.target.value);
            this.elements.tempoInput.value = value;
            this.tempoController.setTempo(value);
            this.tempoController.saveSettings();
            
            // 수동으로 템포를 변경한 경우 콤보박스 초기화
            this.updateProGolferInfo();
        });
        
        this.elements.tempoInput.addEventListener('change', (e) => {
            const value = parseInt(e.target.value);
            this.elements.tempoSlider.value = value;
            this.tempoController.setTempo(value);
            this.tempoController.saveSettings();
            
            // 수동으로 템포를 변경한 경우 콤보박스 초기화
            this.updateProGolferInfo();
        });
        
        // 프로골퍼 선택
        this.elements.proGolferSelect.addEventListener('change', (e) => {
            const selectedTempo = parseInt(e.target.value);
            if (selectedTempo) {
                // 선택된 프로골퍼의 BPM으로 템포 설정
                this.elements.tempoSlider.value = selectedTempo;
                this.elements.tempoInput.value = selectedTempo;
                this.tempoController.setTempo(selectedTempo);
                this.tempoController.saveSettings();
            }
            this.updateProGolferInfo();
        });
        
        // 볼륨 컨트롤
        this.elements.volumeSlider.addEventListener('input', (e) => {
            const value = parseInt(e.target.value);
            this.tempoController.setVolume(value);
            this.tempoController.saveSettings();
        });
        
        // 사운드 타입 선택
        this.elements.soundSelect.addEventListener('change', (e) => {
            this.tempoController.setSoundType(e.target.value);
            this.tempoController.saveSettings();
            // 테스트 사운드 재생
            setTimeout(() => this.tempoController.playTestSound(), 100);
        });
        
        // 시퀀스 타입 선택
        this.elements.sequenceSelect.addEventListener('change', (e) => {
            this.tempoController.setSequenceType(e.target.value);
            this.tempoController.saveSettings();
            this.updateSequenceInfo();
        });
        
        // 휴식 시간 설정
        this.elements.restDuration.addEventListener('change', (e) => {
            const value = parseInt(e.target.value);
            this.tempoController.setRestDuration(value);
            this.tempoController.saveSettings();
        });
        
        // 자동 반복 설정
        this.elements.autoRepeat.addEventListener('change', (e) => {
            this.tempoController.setAutoRepeat(e.target.checked);
            this.tempoController.saveSettings();
        });
        
        // 배경 음악 설정
        this.elements.backgroundMusicSelect.addEventListener('change', (e) => {
            this.tempoController.setBackgroundMusic(e.target.value);
            this.tempoController.saveSettings();
        });
        
        // 효과음 설정
        this.elements.soundEffects.addEventListener('change', (e) => {
            this.tempoController.setSoundEffects(e.target.checked);
            this.tempoController.saveSettings();
        });
        
        // 백그라운드 메트로놈 설정
        this.elements.backgroundMetronome.addEventListener('change', (e) => {
            this.tempoController.setBackgroundMetronome(e.target.checked);
            this.tempoController.saveSettings();
        });
        
        // 단계 카드 클릭 이벤트 (미리보기)
        this.elements.phaseCards.forEach((card, index) => {
            card.addEventListener('click', () => {
                const phase = card.dataset.phase;
                if (phase && !this.tempoController.isPlaying) {
                    this.previewPhase(phase);
                }
            });
        });
        
        // 키보드 단축키
        document.addEventListener('keydown', (e) => {
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') {
                return; // 입력 필드에서는 단축키 비활성화
            }
            
            switch (e.code) {
                case 'Space':
                    e.preventDefault();
                    if (this.tempoController.isPlaying) {
                        this.stopMetronome();
                    } else {
                        this.startMetronome();
                    }
                    break;
                case 'Escape':
                    this.stopMetronome();
                    break;
                case 'ArrowUp':
                    e.preventDefault();
                    this.adjustTempo(5);
                    break;
                case 'ArrowDown':
                    e.preventDefault();
                    this.adjustTempo(-5);
                    break;
            }
        });
    }
    
    /**
     * 템포 컨트롤러 콜백 설정
     */
    setupTempoControllerCallbacks() {
        // 단계 변경 시
        this.tempoController.onPhaseChange = (phaseInfo) => {
            this.updatePhaseDisplay(phaseInfo.phase);
            this.highlightPhaseCard(phaseInfo.phase);
        };
        
        // 시퀀스 완료 시
        this.tempoController.onSequenceComplete = () => {
            this.onSequenceComplete();
        };
        
        // 템포 업데이트 시
        this.tempoController.onTempoUpdate = (tempo) => {
            this.elements.tempoSlider.value = tempo;
            this.elements.tempoInput.value = tempo;
        };
    }
    
    /**
     * 메트로놈 시작
     */
    async startMetronome() {
        if (this.tempoController.isPlaying) {
            return;
        }
        
        try {
            // 버튼 상태 업데이트
            this.elements.playBtn.disabled = true;
            this.elements.playBtn.innerHTML = '<i class=\"fas fa-spinner fa-spin\"></i> 시작 중...';
            
            // 모바일 오디오 컨텍스트 활성화 (사용자 제스처 필요)
            if (this.audioEngine && this.audioEngine.audioContext) {
                if (this.audioEngine.audioContext.state === 'suspended') {
                    await this.audioEngine.audioContext.resume();
                }
            }
            
            // 메트로놈 시작
            await this.tempoController.start();
            
            // UI 업데이트
            this.updatePlayingState(true);
            
        } catch (error) {
            console.error('Failed to start metronome:', error);
            this.showError('메트로놈을 시작할 수 없습니다. 화면을 터치한 후 다시 시도해주세요.');
            
            // 버튼 상태 복원
            this.elements.playBtn.disabled = false;
            this.elements.playBtn.innerHTML = '<i class=\"fas fa-play\"></i> 시작';
        }
    }
    
    /**
     * 메트로놈 정지
     */
    stopMetronome() {
        this.tempoController.stop();
        this.updatePlayingState(false);
        this.clearPhaseHighlights();
        this.updatePhaseDisplay('ready');
    }
    
    /**
     * 재생 상태 UI 업데이트
     */
    updatePlayingState(isPlaying) {
        if (isPlaying) {
            this.elements.playBtn.disabled = true;
            this.elements.playBtn.innerHTML = '<i class=\"fas fa-play\"></i> 재생 중';
            this.elements.stopBtn.disabled = false;
            
            // 컨트롤 비활성화
            this.elements.sequenceSelect.disabled = true;
            
        } else {
            this.elements.playBtn.disabled = false;
            this.elements.playBtn.innerHTML = '<i class=\"fas fa-play\"></i> 시작';
            this.elements.stopBtn.disabled = true;
            
            // 컨트롤 활성화
            this.elements.sequenceSelect.disabled = false;
        }
    }
    
    /**
     * 단계 표시 업데이트
     */
    updatePhaseDisplay(phase) {
        const phaseNames = {
            ready: '레디',
            sway: '스웨이',
            set: '셋',
            through: '쓰루',
            hold: '홀드'
        };
        
        const displayName = phaseNames[phase] || phase;
        
        // 텍스트 업데이트
        this.elements.phaseText.textContent = displayName;
        
        // 애니메이션 효과
        this.elements.phaseText.classList.remove('active', 'beating');
        this.elements.phaseDot.classList.remove('active');
        
        // 약간의 지연 후 애니메이션 적용
        setTimeout(() => {
            this.elements.phaseText.classList.add('active', 'beating');
            this.elements.phaseDot.classList.add('active');
        }, 50);
        
        // 애니메이션 제거
        setTimeout(() => {
            this.elements.phaseText.classList.remove('beating');
        }, 600);
    }
    
    /**
     * 단계 카드 하이라이트
     */
    highlightPhaseCard(phase) {
        // 모든 카드에서 active 클래스 제거
        this.elements.phaseCards.forEach(card => {
            card.classList.remove('active');
        });
        
        // 현재 단계 카드에 active 클래스 추가
        const currentCard = document.querySelector(`[data-phase=\"${phase}\"]`);
        if (currentCard) {
            currentCard.classList.add('active');
        }
    }
    
    /**
     * 단계 하이라이트 제거
     */
    clearPhaseHighlights() {
        this.elements.phaseCards.forEach(card => {
            card.classList.remove('active');
        });
    }
    
    /**
     * 단계 미리보기
     */
    previewPhase(phase) {
        this.updatePhaseDisplay(phase);
        this.highlightPhaseCard(phase);
        
        // 사운드 재생
        if (this.audioEngine && this.audioEngine.isInitialized) {
            this.audioEngine.playPhaseSound(phase);
        } else if (this.audioEngine) {
            this.audioEngine.initAudio().then(() => {
                this.audioEngine.setVolume(this.tempoController.volume / 100);
                this.audioEngine.setSoundType(this.tempoController.soundType);
                this.audioEngine.playPhaseSound(phase);
            });
        }
        
        // 잠시 후 하이라이트 제거
        setTimeout(() => {
            if (!this.tempoController.isPlaying) {
                this.clearPhaseHighlights();
                this.updatePhaseDisplay('ready');
            }
        }, 1000);
    }
    
    /**
     * 시퀀스 정보 업데이트
     */
    updateSequenceInfo() {
        const sequence = this.tempoController.getCurrentSequence();
        
        // 단계 카드 업데이트
        this.elements.phaseCards.forEach((card, index) => {
            if (index < sequence.phases.length) {
                const phase = sequence.phases[index];
                const description = sequence.descriptions[index];
                
                card.dataset.phase = phase;
                card.style.display = 'block';
                
                const titleElement = card.querySelector('h4');
                const descElement = card.querySelector('p');
                
                if (titleElement) {
                    titleElement.textContent = `${this.tempoController.getPhaseDisplayName(phase)} (${phase.charAt(0).toUpperCase() + phase.slice(1)})`;
                }
                
                if (descElement) {
                    descElement.textContent = description;
                }
            } else {
                card.style.display = 'none';
            }
        });
    }
    
    /**
     * 시퀀스 완료 처리
     */
    onSequenceComplete() {
        // 성공 사운드 재생 (자동 반복이 비활성화된 경우)
        if (!this.tempoController.autoRepeat && this.audioEngine && this.audioEngine.isInitialized) {
            setTimeout(() => {
                this.audioEngine.playSuccessSound();
            }, 500);
        }
    }
    
    /**
     * 템포 조절
     */
    adjustTempo(delta) {
        const currentTempo = this.tempoController.tempo;
        const newTempo = Math.max(60, Math.min(120, currentTempo + delta));
        
        this.tempoController.setTempo(newTempo);
        this.elements.tempoSlider.value = newTempo;
        this.elements.tempoInput.value = newTempo;
        this.tempoController.saveSettings();
        this.updateProGolferInfo();
    }
    
    /**
     * 프로골퍼 정보 업데이트
     */
    updateProGolferInfo() {
        const currentTempo = this.tempoController.tempo;
        const selectedTempo = this.elements.proGolferSelect.value;
        const proGolfer = this.tempoController.getProGolferPreset(currentTempo);
        
        // 콤보박스 선택값과 현재 템포 동기화
        if (selectedTempo && parseInt(selectedTempo) !== currentTempo) {
            this.elements.proGolferSelect.value = '';
        } else if (!selectedTempo && proGolfer) {
            // 현재 템포가 프로골퍼 프리셋과 일치하면 콤보박스에서 선택
            this.elements.proGolferSelect.value = currentTempo.toString();
        }
        
        // 프로골퍼 정보 표시 여부 결정
        const shouldShowInfo = (selectedTempo && selectedTempo === currentTempo.toString()) || 
                              (!selectedTempo && proGolfer);
        
        if (shouldShowInfo && proGolfer) {
            // 프로골퍼 정보 표시
            const nameElement = this.elements.proGolferInfo.querySelector('.pro-name');
            const descElement = this.elements.proGolferInfo.querySelector('.pro-description');
            
            if (nameElement && descElement) {
                nameElement.textContent = `🏌️‍♂️ ${proGolfer.name} (${currentTempo} BPM)`;
                descElement.textContent = proGolfer.description;
            }
            
            this.elements.proGolferInfo.style.display = 'block';
        } else {
            // 프로골퍼 정보 숨기기
            this.elements.proGolferInfo.style.display = 'none';
        }
    }
    
    /**
     * 오디오 지원 확인
     */
    checkAudioSupport() {
        if (!AudioEngine.isSupported()) {
            this.showError('이 브라우저는 Web Audio API를 지원하지 않습니다. 최신 브라우저를 사용해주세요.');
        }
    }
    
    /**
     * 에러 메시지 표시
     */
    showError(message) {
        // 간단한 알림 표시
        const notification = document.createElement('div');
        notification.className = 'error-notification';
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #ff4444;
            color: white;
            padding: 16px 24px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
            z-index: 1000;
            max-width: 300px;
            font-size: 14px;
            line-height: 1.4;
        `;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        // 5초 후 자동 제거
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 5000);
        
        // 클릭 시 제거
        notification.addEventListener('click', () => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        });
    }
    
    /**
     * 성공 메시지 표시
     */
    showSuccess(message) {
        // 간단한 성공 알림 표시
        const notification = document.createElement('div');
        notification.className = 'success-notification';
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #44aa44;
            color: white;
            padding: 16px 24px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
            z-index: 1000;
            max-width: 300px;
            font-size: 14px;
            line-height: 1.4;
        `;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        // 3초 후 자동 제거
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 3000);
    }
    
    /**
     * 정리 작업
     */
    cleanup() {
        if (this.tempoController) {
            this.tempoController.cleanup();
        }
        
        if (this.audioEngine) {
            this.audioEngine.cleanup();
        }
    }
}

// 앱 인스턴스 생성 및 전역 참조
window.golfTempoApp = new GolfTempoApp();

// 페이지 언로드 시 정리
window.addEventListener('beforeunload', () => {
    if (window.golfTempoApp) {
        window.golfTempoApp.cleanup();
    }
});