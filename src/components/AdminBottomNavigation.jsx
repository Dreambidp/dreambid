import { useLocation, useNavigate } from 'react-router-dom';
import { 
  HomeIcon,
  SparklesIcon,
  DocumentTextIcon,
  QuestionMarkCircleIcon,
  NewspaperIcon,
  UsersIcon
} from '@heroicons/react/24/outline';

function AdminBottomNavigation() {
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + '/');

  const navItems = [
    { path: '/admin/dashboard', label: 'Dashboard', icon: HomeIcon },
    { path: '/admin/properties', label: 'Properties', icon: DocumentTextIcon },
    { path: '/admin/featured', label: 'Featured', icon: SparklesIcon },
    { path: '/admin/enquiries', label: 'Enquiries', icon: QuestionMarkCircleIcon },
    { path: '/admin/blogs', label: 'Blogs', icon: NewspaperIcon },
    { path: '/admin/users', label: 'Users', icon: UsersIcon }
  ];

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 bg-midnight-800 border-t border-midnight-700 shadow-lg md:hidden z-40"
      style={{
        paddingBottom: 'max(0.375rem, env(safe-area-inset-bottom, 0px))',
        paddingLeft: 'env(safe-area-inset-left, 0px)',
        paddingRight: 'env(safe-area-inset-right, 0px)',
      }}
    >
      <div className="flex items-stretch h-16">
        {navItems.map(({ path, label, icon: Icon }) => (
          <button
            key={path}
            type="button"
            onClick={() => navigate(path)}
            className={`flex flex-col items-center justify-center flex-1 min-w-0 px-0.5 transition-all duration-200 ${
              isActive(path)
                ? 'text-gold bg-midnight-700'
                : 'text-text-muted hover:text-gold hover:bg-midnight-750'
            }`}
            title={label}
            aria-label={label}
            aria-current={isActive(path) ? 'page' : undefined}
          >
            <Icon className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" aria-hidden="true" />
            <span className="text-[9px] min-[350px]:text-[10px] sm:text-xs mt-0.5 font-medium leading-tight tracking-tight truncate max-w-full">
              {label}
            </span>
          </button>
        ))}
      </div>
    </nav>
  );
}

export default AdminBottomNavigation;
