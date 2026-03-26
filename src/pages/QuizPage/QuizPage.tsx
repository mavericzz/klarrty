import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSession } from '../../hooks/useSession'
import { useQuizEngine } from '../../hooks/useQuizEngine'
import ProgressBar from '../../components/ProgressBar'
import QuestionCard from '../../components/QuestionCard'
import styles from './QuizPage.module.css'

type LoadingPhase = 'crack' | 'depths' | 'abyss'

const LOADING_MESSAGES: Record<LoadingPhase, string> = {
  crack: 'Analyzing your patterns...',
  depths: 'Going deeper...',
  abyss: 'Entering the abyss...',
}

function getPhaseBackground(phase: string): string {
  switch (phase) {
    case 'warmup':
    case 'mirror':
      return styles.bgDefault
    case 'crack':
      return styles.bgDark
    case 'depths':
      return styles.bgDepths
    case 'abyss':
      return styles.bgAbyss
    default:
      return styles.bgDefault
  }
}

function isLoadingPhase(phase: string): phase is LoadingPhase {
  return phase === 'crack' || phase === 'depths' || phase === 'abyss'
}

function QuizPage() {
  const navigate = useNavigate()
  const { sessionId } = useSession()
  const {
    currentQuestion,
    phase,
    progress,
    totalQuestions,
    isLoadingAI,
    isTierComplete,
    isComplete,
    submitAnswer,
    initializeQuiz,
  } = useQuizEngine({ sessionId })

  useEffect(() => {
    initializeQuiz()
  }, [initializeQuiz])

  useEffect(() => {
    if (isTierComplete || isComplete) {
      navigate('/reveal')
    }
  }, [isTierComplete, isComplete, navigate])

  const backgroundClass = getPhaseBackground(phase)
  const loadingMessage = isLoadingPhase(phase)
    ? LOADING_MESSAGES[phase]
    : 'Loading...'

  return (
    <div className={`${styles.page} ${backgroundClass}`}>
      <div className={styles.container}>
        <ProgressBar
          current={progress}
          total={totalQuestions}
          phase={phase}
        />

        <div className={styles.cardArea}>
          {isLoadingAI && (
            <div className={styles.loadingOverlay}>
              <p className={styles.loadingText}>{loadingMessage}</p>
            </div>
          )}

          {!isLoadingAI && currentQuestion && (
            <QuestionCard
              question={currentQuestion}
              onSelect={submitAnswer}
              disabled={isLoadingAI}
            />
          )}
        </div>
      </div>
    </div>
  )
}

export default QuizPage
