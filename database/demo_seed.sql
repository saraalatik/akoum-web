-- Optional fictional records for demos. Re-running this file does not overwrite existing records.
INSERT IGNORE INTO users (full_name, username, password_hash, role, grade) VALUES
  ('Demo Student - Noor Hamdan', 'demo_student_01', '$2b$12$ehVPhxv.mEUehYZKuVkzNOYHUa4.BcJCaNiMzaxhvT6rVlG1N7tn6', 'student', 'Grade 3'),
  ('Demo Student - Adam Saad', 'demo_student_02', '$2b$12$vetVz5j4p9XMO.koXg2pm.wR3UW9hsMVEpvhLJd3DD6aBTBFooO2q', 'student', 'Grade 5'),
  ('Demo Student - Layla Rahman', 'demo_student_03', '$2b$12$vweCVybRFWieBO.RvLGzN.EUuXkh7eUMNrI8qpE1lQCyui8nQfhWi', 'student', 'Grade 7'),
  ('Demo Student - Sami Younes', 'demo_student_04', '$2b$12$8LjDgoQwnMf30Iju5p4CIumYXq57by48dOPhjW8nZ.Kp40SNeFvsS', 'student', 'Grade 9'),
  ('Demo Student - Mariam Abbas', 'demo_student_05', '$2b$12$vxrip3sjWcncbE70exemBu/0ByGHWtMiL9FPaee4xqrM9cfAT1AYi', 'student', 'Grade 2'),
  ('Demo Student - Rami Daher', 'demo_student_06', '$2b$12$vxQbvM.1tnOq8oLEGIz2leYLn/EyA01WkgOZf7C2brjIl92FrZd4q', 'student', 'Grade 4'),
  ('Demo Student - Jana Saleh', 'demo_student_07', '$2b$12$FGdVcUYKtxHgkfweuKS23.7sfdkrUFtjBCF0bd2BNrHroE5aqDoEm', 'student', 'Grade 6'),
  ('Demo Student - Fadi Khalil', 'demo_student_08', '$2b$12$VNTwP2.gHoEc.IO32bl22OH4Y3WarchhbysYA7kKnNZ9WLoSYxSiq', 'student', 'Grade 8');

INSERT IGNORE INTO center_tutors (name) VALUES
  ('Demo Tutor - Leila Hassan'),
  ('Demo Tutor - Omar Khalil'),
  ('Demo Tutor - Maya Saleh'),
  ('Demo Tutor - Karim Nasser'),
  ('Demo Tutor - Rania Mansour'),
  ('Demo Tutor - Ziad Farah'),
  ('Demo Tutor - Dima Khoury'),
  ('Demo Tutor - Tarek Issa');
