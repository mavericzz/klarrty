import styles from './ProfileSection.module.css'

interface ProfileSectionProps {
  label: string
  content: string
  isNew?: boolean
}

function ProfileSection({ label, content, isNew = false }: ProfileSectionProps) {
  const sectionClasses = [
    styles.section,
    isNew ? styles.sectionNew : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={sectionClasses}>
      <p className={styles.label}>{label}</p>
      <p className={styles.content}>{content}</p>
    </div>
  )
}

export default ProfileSection
