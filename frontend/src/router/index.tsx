import { createBrowserRouter } from 'react-router-dom'
import HomePage from '../pages/HomePage'
import ResultPage from '../pages/ResultPage'
import HistoryPage from '../pages/HistoryPage'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <HomePage />,
  },
  {
    path: '/result',
    element: <ResultPage />,
  },
  {
    path: '/history',
    element: <HistoryPage />,
  },
])
