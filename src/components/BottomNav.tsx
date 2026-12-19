import { NavLink } from 'react-router-dom'
import { IconCalendar, IconChart, IconHome, IconUsers } from './Icons'

const items = [
  { to: '/', label: 'Accueil', icon: IconHome, end: true },
  { to: '/calendrier', label: 'Calendrier', icon: IconCalendar },
  { to: '/classement', label: 'Classement', icon: IconChart },
  { to: '/personnages', label: 'Persos', icon: IconUsers },
]

export function BottomNav() {
  return (
    <nav className="nav" aria-label="Navigation principale">
      {items.map(({ to, label, icon: Icon, end }) => (
        <NavLink key={to} to={to} end={end} className={({ isActive }) => 'nav__item' + (isActive ? ' is-active' : '')}>
          <Icon />
          {label}
        </NavLink>
      ))}
    </nav>
  )
}
