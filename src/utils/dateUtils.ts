// حساب العمر
export const calculateAge = (birthDate: string, deathDate?: string): string => {
  const birth = new Date(birthDate);
  const end = deathDate ? new Date(deathDate) : new Date();
  
  let years = end.getFullYear() - birth.getFullYear();
  let months = end.getMonth() - birth.getMonth();
  
  if (months < 0) {
    years--;
    months += 12;
  }
  
  if (deathDate) {
    return `${years} سنة`;
  }
  
  if (years === 0) {
    return `${months} شهر`;
  }
  
  return `${years} سنة`;
};

export const formatDateWithHijri = (dateString: string) => {
  const date = new Date(dateString);
  const gregorian = date.toLocaleDateString('ar-SA', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric',
    calendar: 'gregory'
  });
  const hijri = date.toLocaleDateString('ar-SA', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric',
    calendar: 'islamic'
  });
  return `${gregorian} (${hijri})`;
};
