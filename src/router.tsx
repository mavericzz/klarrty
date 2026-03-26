import { createBrowserRouter } from 'react-router-dom'
import LandingPage from './pages/LandingPage/LandingPage'
import QuizPage from './pages/QuizPage/QuizPage'
import RevealPage from './pages/RevealPage/RevealPage'
import ProfilePage from './pages/ProfilePage/ProfilePage'
import ReferralLanding from './pages/ReferralLanding/ReferralLanding'
import PaymentSuccess from './pages/PaymentSuccess/PaymentSuccess'

export const router = createBrowserRouter([
  { path: '/', element: <LandingPage /> },
  { path: '/quiz', element: <QuizPage /> },
  { path: '/reveal', element: <RevealPage /> },
  { path: '/profile', element: <ProfilePage /> },
  { path: '/r/:code', element: <ReferralLanding /> },
  { path: '/payment/success', element: <PaymentSuccess /> },
])
