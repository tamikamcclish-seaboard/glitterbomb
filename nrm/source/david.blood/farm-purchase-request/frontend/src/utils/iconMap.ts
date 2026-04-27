import type { SvgIconComponent } from '@mui/icons-material';
import AgricultureIcon from '@mui/icons-material/Agriculture';
import BuildIcon from '@mui/icons-material/Build';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import ScienceIcon from '@mui/icons-material/Science';
import HealthAndSafetyIcon from '@mui/icons-material/HealthAndSafety';
import HandymanIcon from '@mui/icons-material/Handyman';
import EditNoteIcon from '@mui/icons-material/EditNote';
import CategoryIcon from '@mui/icons-material/Category';

const iconMap: Record<string, SvgIconComponent> = {
  agriculture: AgricultureIcon,
  build: BuildIcon,
  restaurant: RestaurantIcon,
  science: ScienceIcon,
  health_and_safety: HealthAndSafetyIcon,
  handyman: HandymanIcon,
  edit_note: EditNoteIcon,
};

export function getCategoryIcon(iconName: string): SvgIconComponent {
  return iconMap[iconName] ?? CategoryIcon;
}
