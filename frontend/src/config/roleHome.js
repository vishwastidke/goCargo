export function getHomePath(user) {
  const role = user?.data?.role || user?.role;
  switch (role) {
    case 'ADMIN':
      return '/admin';
    case 'SHIPPER':
      return '/home';
    case 'LSP':
      return '/home';
    default:
      return '/';
  }
}
