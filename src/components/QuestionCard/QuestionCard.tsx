import { useState, useCallback } from 'react'
import type { Question } from '../../engines/types'
import styles from './QuestionCard.module.css'

interface QuestionCardProps {
  question: Question
  onSelect: (index: number) => void
  disabled: boolean
}

function highlightQuoted(text: string): React.ReactNode[] {
  const parts = text.split(/(".*?")/g)
  return parts.map((part, i) => {
    if (part.startsWith('"') && part.endsWith('"')) {
      return (
        <span key={i} className={styles.highlight}>
          {part}
        </span>
      )
    }
    return part
  })
}

function QuestionCard({ question, onSelect, disabled }: QuestionCardProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)

  const handleSelect = useCallback(
    (index: number) => {
      if (disabled || selectedIndex !== null) return
      setSelectedIndex(index)
      setTimeout(() => {
        onSelect(index)
      }, 300)
    },
    [disabled, selectedIndex, onSelect]
  )

  return (
    <div className={styles.card} key={question.id}>
      <p className={styles.questionText}>
        {highlightQuoted(question.text)}
      </p>
      <div className={styles.options}>
        {question.options.map((option, index) => {
          const isSelected = selectedIndex === index
          const isDisabled = disabled || selectedIndex !== null

          const optionClasses = [
            styles.option,
            isSelected ? styles.optionSelected : '',
            isDisabled ? styles.optionDisabled : '',
          ]
            .filter(Boolean)
            .join(' ')

          return (
            <button
              key={index}
              className={optionClasses}
              onClick={() => handleSelect(index)}
              disabled={isDisabled}
              type="button"
            >
              {option.text}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default QuestionCard
