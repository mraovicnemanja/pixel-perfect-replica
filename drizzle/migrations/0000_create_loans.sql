CREATE TABLE public.loans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid DEFAULT auth.uid(),
  borrower_name text NOT NULL CHECK (char_length(btrim(borrower_name)) BETWEEN 1 AND 120),
  borrower_email text CHECK (borrower_email IS NULL OR char_length(borrower_email) <= 255),
  book_title text NOT NULL CHECK (char_length(btrim(book_title)) BETWEEN 1 AND 200),
  author text NOT NULL CHECK (char_length(btrim(author)) BETWEEN 1 AND 120),
  borrowed_at date NOT NULL DEFAULT current_date,
  due_date date,
  status text NOT NULL DEFAULT 'borrowed' CHECK (status IN ('borrowed', 'returned')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX loans_user_id_idx ON public.loans (user_id);
CREATE INDEX loans_borrower_name_idx ON public.loans (borrower_name);
CREATE INDEX loans_created_at_idx ON public.loans (created_at DESC, id);

GRANT SELECT, INSERT, UPDATE ON public.loans TO authenticated;
GRANT ALL ON public.loans TO service_role;

ALTER TABLE public.loans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Signed-in users can view all loans" ON public.loans
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Signed-in users can add loans as themselves" ON public.loans
  FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "Signed-in users can update loans" ON public.loans
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);