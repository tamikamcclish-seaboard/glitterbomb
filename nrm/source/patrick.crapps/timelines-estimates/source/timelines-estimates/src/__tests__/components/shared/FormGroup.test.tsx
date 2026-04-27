import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { FormGroup } from '../../../components/shared/FormGroup/FormGroup';

describe('FormGroup', () => {
  it('label renders with text matching label prop', () => {
    render(
      <FormGroup label="Project Name" htmlFor="project-name">
        <input id="project-name" />
      </FormGroup>
    );

    const label = screen.getByText('Project Name');
    expect(label).toBeInTheDocument();
    expect(label.tagName).toBe('LABEL');
  });

  it('htmlFor attribute matches htmlFor prop', () => {
    render(
      <FormGroup label="Project Name" htmlFor="project-name">
        <input id="project-name" />
      </FormGroup>
    );

    expect(screen.getByText('Project Name')).toHaveAttribute('for', 'project-name');
  });

  it('tooltip trigger is not rendered when tooltip is undefined', () => {
    render(
      <FormGroup label="Project Name" htmlFor="project-name">
        <input id="project-name" />
      </FormGroup>
    );

    expect(screen.queryByLabelText(/more info/i)).not.toBeInTheDocument();
  });

  it('tooltip text appears in DOM when tooltip prop is provided and trigger is hovered', () => {
    render(
      <FormGroup label="Project Name" htmlFor="project-name" tooltip="Enter the project name">
        <input id="project-name" />
      </FormGroup>
    );

    const trigger = screen.getByLabelText('More info about Project Name');
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    fireEvent.mouseEnter(trigger);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Enter the project name');
  });

  it('tooltip text appears in DOM when trigger is focused', () => {
    render(
      <FormGroup label="Project Name" htmlFor="project-name" tooltip="Enter the project name">
        <input id="project-name" />
      </FormGroup>
    );

    const trigger = screen.getByLabelText('More info about Project Name');
    fireEvent.focus(trigger);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Enter the project name');
  });

  it('tooltip hides on mouseLeave', () => {
    render(
      <FormGroup label="Project Name" htmlFor="project-name" tooltip="Enter the project name">
        <input id="project-name" />
      </FormGroup>
    );

    const trigger = screen.getByLabelText('More info about Project Name');
    fireEvent.mouseEnter(trigger);
    expect(screen.getByRole('tooltip')).toBeInTheDocument();

    fireEvent.mouseLeave(trigger);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('tooltip hides on blur', () => {
    render(
      <FormGroup label="Project Name" htmlFor="project-name" tooltip="Enter the project name">
        <input id="project-name" />
      </FormGroup>
    );

    const trigger = screen.getByLabelText('More info about Project Name');
    fireEvent.focus(trigger);
    expect(screen.getByRole('tooltip')).toBeInTheDocument();

    fireEvent.blur(trigger);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });
});
